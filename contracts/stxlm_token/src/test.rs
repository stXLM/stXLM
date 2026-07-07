#![cfg(test)]

use super::*;
use soroban_sdk::testutils::Address as _;
use soroban_sdk::Env;

fn setup(env: &Env) -> (Address, StxlmTokenClient<'_>) {
    let admin = Address::generate(env);
    let contract_id = env.register(StxlmToken, ());
    let client = StxlmTokenClient::new(env, &contract_id);
    client.initialize(&admin);
    (admin, client)
}

#[test]
fn test_mint_and_balance() {
    let env = Env::default();
    env.mock_all_auths();
    let (_admin, client) = setup(&env);
    let user = Address::generate(&env);

    client.mint(&user, &1_000_0000);
    assert_eq!(client.balance(&user), 1_000_0000);
    assert_eq!(client.total_supply(), 1_000_0000);
}

#[test]
fn test_transfer() {
    let env = Env::default();
    env.mock_all_auths();
    let (_admin, client) = setup(&env);
    let alice = Address::generate(&env);
    let bob = Address::generate(&env);

    client.mint(&alice, &500_0000);
    client.transfer(&alice, &bob, &200_0000);

    assert_eq!(client.balance(&alice), 300_0000);
    assert_eq!(client.balance(&bob), 200_0000);
}

#[test]
fn test_burn() {
    let env = Env::default();
    env.mock_all_auths();
    let (_admin, client) = setup(&env);
    let user = Address::generate(&env);

    client.mint(&user, &500_0000);
    client.burn(&user, &200_0000);

    assert_eq!(client.balance(&user), 300_0000);
    assert_eq!(client.total_supply(), 300_0000);
}

#[test]
fn test_transfer_insufficient_balance_fails() {
    let env = Env::default();
    env.mock_all_auths();
    let (_admin, client) = setup(&env);
    let alice = Address::generate(&env);
    let bob = Address::generate(&env);

    client.mint(&alice, &100_0000);
    let result = client.try_transfer(&alice, &bob, &200_0000);
    assert!(result.is_err());
}

#[test]
fn test_mint_requires_admin_auth() {
    let env = Env::default();
    let admin = Address::generate(&env);
    let contract_id = env.register(StxlmToken, ());
    let client = StxlmTokenClient::new(&env, &contract_id);

    // initialize() itself needs no auth; mint() does, so calling it with
    // no auths mocked/provided must fail.
    client.initialize(&admin);

    let user = Address::generate(&env);
    let result = client.try_mint(&user, &100);
    assert!(result.is_err());
}
