#![cfg(test)]

use super::*;
use soroban_sdk::testutils::{Address as _, Ledger};
use soroban_sdk::Env;

struct Setup<'a> {
    vault: LiquidStakingVaultClient<'a>,
    native: token::TokenClient<'a>,
    native_admin: token::StellarAssetClient<'a>,
    stxlm: stxlm_token::StxlmTokenClient<'a>,
    admin: Address,
    fee_treasury: Address,
}

fn setup(env: &Env) -> Setup<'_> {
    env.mock_all_auths();

    let admin = Address::generate(env);
    let fee_treasury = Address::generate(env);
    let validator = Address::generate(env);

    let vault_id = env.register(LiquidStakingVault, ());
    let vault = LiquidStakingVaultClient::new(env, &vault_id);

    let sac = env.register_stellar_asset_contract_v2(admin.clone());
    let native = token::TokenClient::new(env, &sac.address());
    let native_admin = token::StellarAssetClient::new(env, &sac.address());

    let stxlm_id = env.register(stxlm_token::StxlmToken, ());
    let stxlm = stxlm_token::StxlmTokenClient::new(env, &stxlm_id);
    stxlm.initialize(&vault_id);

    vault.initialize(
        &admin,
        &fee_treasury,
        &sac.address(),
        &stxlm_id,
        &validator,
        &1000u32, // 10%
    );

    Setup {
        vault,
        native,
        native_admin,
        stxlm,
        admin,
        fee_treasury,
    }
}

#[test]
fn test_first_deposit_is_1to1() {
    let env = Env::default();
    let s = setup(&env);
    let user = Address::generate(&env);
    s.native_admin.mint(&user, &1_000_0000);

    let minted = s.vault.deposit_xlm(&user, &100_0000);

    assert_eq!(minted, 100_0000);
    assert_eq!(s.stxlm.balance(&user), 100_0000);
    assert_eq!(s.native.balance(&user), 900_0000);
    assert_eq!(s.vault.get_exchange_rate(), RATE_SCALE);
}

#[test]
fn test_deposit_after_rewards_mints_less_stxlm() {
    let env = Env::default();
    let s = setup(&env);
    let user1 = Address::generate(&env);
    s.native_admin.mint(&user1, &1_000_0000);
    s.vault.deposit_xlm(&user1, &100_0000);

    // Simulate the backend harvesting 10 XLM of rewards and depositing them
    // into the vault before recording the claim.
    s.native_admin.mint(&s.vault.address, &10_0000);
    let (fee, net) = s.vault.claim_rewards(&10_0000);
    assert_eq!(fee, 1_0000); // 10% of 10 XLM
    assert_eq!(net, 9_0000);

    // total_xlm_staked = 109, total_stxlm_minted = 100 -> rate = 1.09
    let rate = s.vault.get_exchange_rate();
    assert_eq!(rate, 10_900_000);

    let user2 = Address::generate(&env);
    s.native_admin.mint(&user2, &1_000_0000);
    let minted = s.vault.deposit_xlm(&user2, &109_0000);
    // 109 XLM at a 1.09 rate should mint ~100 stXLM
    assert_eq!(minted, 100_0000);
}

#[test]
fn test_request_and_complete_unbond_flow() {
    let env = Env::default();
    let s = setup(&env);
    let user = Address::generate(&env);
    s.native_admin.mint(&user, &1_000_0000);
    s.vault.deposit_xlm(&user, &100_0000);

    let xlm_amount = s.vault.request_unbond(&user, &40_0000);
    assert_eq!(xlm_amount, 40_0000);
    assert_eq!(s.stxlm.balance(&user), 60_0000);

    let unbond = s.vault.get_user_unbond(&user).unwrap();
    assert_eq!(unbond.status, UnbondStatus::Pending);
    assert_eq!(unbond.xlm_amount, 40_0000);

    // Not ready yet.
    let result = s.vault.try_complete_unbond(&user);
    assert!(result.is_err());

    // Fast-forward past the 7-day unbond period.
    env.ledger().with_mut(|l| l.timestamp = unbond.ready_at);
    let claimed = s.vault.complete_unbond(&user);
    assert_eq!(claimed, 40_0000);
    assert_eq!(s.native.balance(&user), 900_0000 + 40_0000);

    let unbond = s.vault.get_user_unbond(&user).unwrap();
    assert_eq!(unbond.status, UnbondStatus::Claimed);
}

#[test]
fn test_second_unbond_request_blocked_while_pending() {
    let env = Env::default();
    let s = setup(&env);
    let user = Address::generate(&env);
    s.native_admin.mint(&user, &1_000_0000);
    s.vault.deposit_xlm(&user, &100_0000);

    s.vault.request_unbond(&user, &10_0000);
    let result = s.vault.try_request_unbond(&user, &10_0000);
    assert!(result.is_err());
}

#[test]
fn test_collect_protocol_fees() {
    let env = Env::default();
    let s = setup(&env);
    let user = Address::generate(&env);
    s.native_admin.mint(&user, &1_000_0000);
    s.vault.deposit_xlm(&user, &100_0000);

    s.native_admin.mint(&s.vault.address, &10_0000);
    s.vault.claim_rewards(&10_0000);

    let collected = s.vault.collect_protocol_fees();
    assert_eq!(collected, 1_0000);
    assert_eq!(s.native.balance(&s.fee_treasury), 1_0000);

    let state = s.vault.get_vault_state();
    assert_eq!(state.protocol_fee_accrued, 0);
}

#[test]
fn test_set_fee_treasury() {
    let env = Env::default();
    let s = setup(&env);
    let new_treasury = Address::generate(&env);

    s.vault.set_fee_treasury(&new_treasury);
    let state = s.vault.get_vault_state();
    assert_eq!(state.fee_treasury, new_treasury);
}

#[test]
fn test_exchange_rate_defaults_before_any_stake() {
    let env = Env::default();
    let s = setup(&env);
    assert_eq!(s.vault.get_exchange_rate(), RATE_SCALE);
    let _ = &s.admin; // silence unused-field warning if admin unused elsewhere
}

#[test]
fn test_deposit_requires_positive_amount() {
    let env = Env::default();
    let s = setup(&env);
    let user = Address::generate(&env);
    let result = s.vault.try_deposit_xlm(&user, &0);
    assert!(result.is_err());
}
