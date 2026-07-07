#![no_std]
use soroban_sdk::{
    contract, contractclient, contracterror, contractevent, contractimpl, contracttype, token,
    Address, Env,
};

const RATE_SCALE: i128 = 10_000_000; // 1e7, matches XLM stroop precision
const FEE_RATE_DENOMINATOR: i128 = 10_000; // basis points
const UNBOND_PERIOD_SECONDS: u64 = 7 * 24 * 60 * 60;

#[contractevent]
#[derive(Clone, Debug)]
pub struct Deposited {
    #[topic]
    pub user: Address,
    pub xlm_amount: i128,
    pub stxlm_minted: i128,
    pub exchange_rate: i128,
}

#[contractevent]
#[derive(Clone, Debug)]
pub struct RewardsClaimed {
    pub reward_amount: i128,
    pub fee_amount: i128,
    pub exchange_rate: i128,
}

#[contractevent]
#[derive(Clone, Debug)]
pub struct UnbondRequested {
    #[topic]
    pub user: Address,
    pub stxlm_amount: i128,
    pub xlm_amount: i128,
    pub ready_at: u64,
}

#[contractevent]
#[derive(Clone, Debug)]
pub struct UnbondClaimed {
    #[topic]
    pub user: Address,
    pub xlm_amount: i128,
}

#[contractevent]
#[derive(Clone, Debug)]
pub struct FeesCollected {
    pub amount: i128,
    pub recipient: Address,
}

#[derive(Clone)]
#[contracttype]
enum DataKey {
    Admin,
    FeeTreasury,
    NativeToken,
    StxlmToken,
    ValidatorAddress,
    TotalXlmStaked,
    TotalStxlmMinted,
    ProtocolFeeAccrued,
    ProtocolFeeRate,
    Unbond(Address),
}

#[derive(Clone, Copy, Eq, PartialEq, Debug)]
#[contracttype]
pub enum UnbondStatus {
    Pending,
    Claimed,
}

#[derive(Clone, Debug)]
#[contracttype]
pub struct UnbondRequest {
    pub stxlm_amount: i128,
    pub xlm_amount: i128,
    pub requested_at: u64,
    pub ready_at: u64,
    pub status: UnbondStatus,
}

#[derive(Clone, Debug)]
#[contracttype]
pub struct VaultState {
    pub total_xlm_staked: i128,
    pub total_stxlm_minted: i128,
    pub protocol_fee_accrued: i128,
    pub protocol_fee_rate: u32,
    pub exchange_rate: i128,
    pub fee_treasury: Address,
    pub validator_address: Address,
}

#[contracterror]
#[derive(Copy, Clone, Debug, Eq, PartialEq, PartialOrd, Ord)]
#[repr(u32)]
pub enum Error {
    AlreadyInitialized = 1,
    NotInitialized = 2,
    InvalidAmount = 3,
    UnbondAlreadyPending = 4,
    NoUnbondFound = 5,
    UnbondAlreadyClaimed = 6,
    UnbondNotReady = 7,
    NothingToCollect = 8,
    NoStakeYet = 9,
}

// Minimal client for the stXLM token contract's mint/burn interface. Kept as
// a local trait (rather than a path dependency on the stxlm_token crate) so
// the vault only needs the callee's ABI, not its implementation. A failed
// mint/burn traps the whole call the same way a `Result<(), Error>` return
// would on the callee side, so the success-only signature is enough here.
#[contractclient(name = "StxlmTokenClient")]
pub trait StxlmTokenTrait {
    fn mint(env: Env, to: Address, amount: i128);
    fn burn(env: Env, from: Address, amount: i128);
}

fn read_admin(env: &Env) -> Result<Address, Error> {
    env.storage()
        .instance()
        .get(&DataKey::Admin)
        .ok_or(Error::NotInitialized)
}

fn read_i128(env: &Env, key: DataKey) -> i128 {
    env.storage().instance().get(&key).unwrap_or(0)
}

fn write_i128(env: &Env, key: DataKey, value: i128) {
    env.storage().instance().set(&key, &value);
}

#[contract]
pub struct LiquidStakingVault;

#[contractimpl]
impl LiquidStakingVault {
    pub fn initialize(
        env: Env,
        admin: Address,
        fee_treasury: Address,
        native_token: Address,
        stxlm_token: Address,
        validator_address: Address,
        protocol_fee_rate: u32,
    ) -> Result<(), Error> {
        if env.storage().instance().has(&DataKey::Admin) {
            return Err(Error::AlreadyInitialized);
        }
        admin.require_auth();

        env.storage().instance().set(&DataKey::Admin, &admin);
        env.storage()
            .instance()
            .set(&DataKey::FeeTreasury, &fee_treasury);
        env.storage()
            .instance()
            .set(&DataKey::NativeToken, &native_token);
        env.storage()
            .instance()
            .set(&DataKey::StxlmToken, &stxlm_token);
        env.storage()
            .instance()
            .set(&DataKey::ValidatorAddress, &validator_address);
        env.storage()
            .instance()
            .set(&DataKey::ProtocolFeeRate, &protocol_fee_rate);
        write_i128(&env, DataKey::TotalXlmStaked, 0);
        write_i128(&env, DataKey::TotalStxlmMinted, 0);
        write_i128(&env, DataKey::ProtocolFeeAccrued, 0);

        Ok(())
    }

    pub fn deposit_xlm(env: Env, user: Address, amount: i128) -> Result<i128, Error> {
        if amount <= 0 {
            return Err(Error::InvalidAmount);
        }
        user.require_auth();

        let total_xlm_staked = read_i128(&env, DataKey::TotalXlmStaked);
        let total_stxlm_minted = read_i128(&env, DataKey::TotalStxlmMinted);

        let stxlm_to_mint = if total_stxlm_minted == 0 || total_xlm_staked == 0 {
            amount
        } else {
            amount
                .checked_mul(total_stxlm_minted)
                .expect("overflow")
                / total_xlm_staked
        };

        let native_token: Address = env.storage().instance().get(&DataKey::NativeToken).ok_or(Error::NotInitialized)?;
        let stxlm_token: Address = env.storage().instance().get(&DataKey::StxlmToken).ok_or(Error::NotInitialized)?;

        let native_client = token::TokenClient::new(&env, &native_token);
        native_client.transfer(&user, &env.current_contract_address(), &amount);

        let stxlm_client = StxlmTokenClient::new(&env, &stxlm_token);
        stxlm_client.mint(&user, &stxlm_to_mint);

        write_i128(&env, DataKey::TotalXlmStaked, total_xlm_staked + amount);
        write_i128(
            &env,
            DataKey::TotalStxlmMinted,
            total_stxlm_minted + stxlm_to_mint,
        );

        let exchange_rate = Self::exchange_rate_from(total_xlm_staked + amount, total_stxlm_minted + stxlm_to_mint);
        Deposited {
            user,
            xlm_amount: amount,
            stxlm_minted: stxlm_to_mint,
            exchange_rate,
        }
        .publish(&env);

        Ok(stxlm_to_mint)
    }

    // The vault cannot pull validator rewards on its own; the backend
    // scheduler harvests them off-chain and transfers `reward_amount` of the
    // native token into this contract's address *before* calling this
    // function, which only updates accounting for funds already received.
    pub fn claim_rewards(env: Env, reward_amount: i128) -> Result<(i128, i128), Error> {
        if reward_amount <= 0 {
            return Err(Error::InvalidAmount);
        }
        let admin = read_admin(&env)?;
        admin.require_auth();

        let fee_rate: u32 = env
            .storage()
            .instance()
            .get(&DataKey::ProtocolFeeRate)
            .unwrap_or(0);
        let fee = reward_amount
            .checked_mul(fee_rate as i128)
            .expect("overflow")
            / FEE_RATE_DENOMINATOR;
        let net = reward_amount - fee;

        let total_xlm_staked = read_i128(&env, DataKey::TotalXlmStaked) + net;
        let protocol_fee_accrued = read_i128(&env, DataKey::ProtocolFeeAccrued) + fee;
        write_i128(&env, DataKey::TotalXlmStaked, total_xlm_staked);
        write_i128(&env, DataKey::ProtocolFeeAccrued, protocol_fee_accrued);

        let total_stxlm_minted = read_i128(&env, DataKey::TotalStxlmMinted);
        let exchange_rate = Self::exchange_rate_from(total_xlm_staked, total_stxlm_minted);
        RewardsClaimed {
            reward_amount,
            fee_amount: fee,
            exchange_rate,
        }
        .publish(&env);

        Ok((fee, net))
    }

    pub fn request_unbond(env: Env, user: Address, stxlm_amount: i128) -> Result<i128, Error> {
        if stxlm_amount <= 0 {
            return Err(Error::InvalidAmount);
        }
        user.require_auth();

        if let Some(existing) = env
            .storage()
            .persistent()
            .get::<DataKey, UnbondRequest>(&DataKey::Unbond(user.clone()))
        {
            if existing.status == UnbondStatus::Pending {
                return Err(Error::UnbondAlreadyPending);
            }
        }

        let total_xlm_staked = read_i128(&env, DataKey::TotalXlmStaked);
        let total_stxlm_minted = read_i128(&env, DataKey::TotalStxlmMinted);
        if total_stxlm_minted == 0 {
            return Err(Error::NoStakeYet);
        }

        let xlm_amount = stxlm_amount
            .checked_mul(total_xlm_staked)
            .expect("overflow")
            / total_stxlm_minted;

        let stxlm_token: Address = env.storage().instance().get(&DataKey::StxlmToken).ok_or(Error::NotInitialized)?;
        let stxlm_client = StxlmTokenClient::new(&env, &stxlm_token);
        stxlm_client.burn(&user, &stxlm_amount);

        write_i128(&env, DataKey::TotalXlmStaked, total_xlm_staked - xlm_amount);
        write_i128(
            &env,
            DataKey::TotalStxlmMinted,
            total_stxlm_minted - stxlm_amount,
        );

        let requested_at = env.ledger().timestamp();
        let ready_at = requested_at + UNBOND_PERIOD_SECONDS;
        let request = UnbondRequest {
            stxlm_amount,
            xlm_amount,
            requested_at,
            ready_at,
            status: UnbondStatus::Pending,
        };
        env.storage()
            .persistent()
            .set(&DataKey::Unbond(user.clone()), &request);

        UnbondRequested {
            user,
            stxlm_amount,
            xlm_amount,
            ready_at,
        }
        .publish(&env);

        Ok(xlm_amount)
    }

    pub fn complete_unbond(env: Env, user: Address) -> Result<i128, Error> {
        user.require_auth();

        let mut request: UnbondRequest = env
            .storage()
            .persistent()
            .get(&DataKey::Unbond(user.clone()))
            .ok_or(Error::NoUnbondFound)?;

        if request.status == UnbondStatus::Claimed {
            return Err(Error::UnbondAlreadyClaimed);
        }
        if env.ledger().timestamp() < request.ready_at {
            return Err(Error::UnbondNotReady);
        }

        let native_token: Address = env.storage().instance().get(&DataKey::NativeToken).ok_or(Error::NotInitialized)?;
        let native_client = token::TokenClient::new(&env, &native_token);
        native_client.transfer(&env.current_contract_address(), &user, &request.xlm_amount);

        request.status = UnbondStatus::Claimed;
        env.storage()
            .persistent()
            .set(&DataKey::Unbond(user.clone()), &request);

        UnbondClaimed {
            user,
            xlm_amount: request.xlm_amount,
        }
        .publish(&env);

        Ok(request.xlm_amount)
    }

    pub fn collect_protocol_fees(env: Env) -> Result<i128, Error> {
        let admin = read_admin(&env)?;
        admin.require_auth();

        let amount = read_i128(&env, DataKey::ProtocolFeeAccrued);
        if amount <= 0 {
            return Err(Error::NothingToCollect);
        }

        let fee_treasury: Address = env
            .storage()
            .instance()
            .get(&DataKey::FeeTreasury)
            .ok_or(Error::NotInitialized)?;
        let native_token: Address = env.storage().instance().get(&DataKey::NativeToken).ok_or(Error::NotInitialized)?;
        let native_client = token::TokenClient::new(&env, &native_token);
        native_client.transfer(&env.current_contract_address(), &fee_treasury, &amount);

        write_i128(&env, DataKey::ProtocolFeeAccrued, 0);

        FeesCollected {
            amount,
            recipient: fee_treasury,
        }
        .publish(&env);

        Ok(amount)
    }

    pub fn set_fee_treasury(env: Env, new_treasury: Address) -> Result<(), Error> {
        let admin = read_admin(&env)?;
        admin.require_auth();
        env.storage()
            .instance()
            .set(&DataKey::FeeTreasury, &new_treasury);
        Ok(())
    }

    pub fn get_exchange_rate(env: Env) -> i128 {
        let total_xlm_staked = read_i128(&env, DataKey::TotalXlmStaked);
        let total_stxlm_minted = read_i128(&env, DataKey::TotalStxlmMinted);
        Self::exchange_rate_from(total_xlm_staked, total_stxlm_minted)
    }

    pub fn get_vault_state(env: Env) -> Result<VaultState, Error> {
        let total_xlm_staked = read_i128(&env, DataKey::TotalXlmStaked);
        let total_stxlm_minted = read_i128(&env, DataKey::TotalStxlmMinted);
        Ok(VaultState {
            total_xlm_staked,
            total_stxlm_minted,
            protocol_fee_accrued: read_i128(&env, DataKey::ProtocolFeeAccrued),
            protocol_fee_rate: env
                .storage()
                .instance()
                .get(&DataKey::ProtocolFeeRate)
                .ok_or(Error::NotInitialized)?,
            exchange_rate: Self::exchange_rate_from(total_xlm_staked, total_stxlm_minted),
            fee_treasury: env
                .storage()
                .instance()
                .get(&DataKey::FeeTreasury)
                .ok_or(Error::NotInitialized)?,
            validator_address: env
                .storage()
                .instance()
                .get(&DataKey::ValidatorAddress)
                .ok_or(Error::NotInitialized)?,
        })
    }

    pub fn get_user_unbond(env: Env, user: Address) -> Option<UnbondRequest> {
        env.storage().persistent().get(&DataKey::Unbond(user))
    }

    fn exchange_rate_from(total_xlm_staked: i128, total_stxlm_minted: i128) -> i128 {
        if total_stxlm_minted == 0 {
            RATE_SCALE
        } else {
            total_xlm_staked * RATE_SCALE / total_stxlm_minted
        }
    }
}

mod test;
