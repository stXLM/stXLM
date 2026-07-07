import { Buffer } from "buffer";
import { Address } from "@stellar/stellar-sdk";
import {
  AssembledTransaction,
  Client as ContractClient,
  ClientOptions as ContractClientOptions,
  MethodOptions,
  Result,
  Spec as ContractSpec,
} from "@stellar/stellar-sdk/contract";
import type {
  u32,
  i32,
  u64,
  i64,
  u128,
  i128,
  u256,
  i256,
  Option,
  Timepoint,
  Duration,
} from "@stellar/stellar-sdk/contract";
export * from "@stellar/stellar-sdk";
export * as contract from "@stellar/stellar-sdk/contract";
export * as rpc from "@stellar/stellar-sdk/rpc";

if (typeof window !== "undefined") {
  //@ts-ignore Buffer exists
  window.Buffer = window.Buffer || Buffer;
}




export const Errors = {
  1: {message:"AlreadyInitialized"},
  2: {message:"NotInitialized"},
  3: {message:"InvalidAmount"},
  4: {message:"UnbondAlreadyPending"},
  5: {message:"NoUnbondFound"},
  6: {message:"UnbondAlreadyClaimed"},
  7: {message:"UnbondNotReady"},
  8: {message:"NothingToCollect"},
  9: {message:"NoStakeYet"}
}



export interface VaultState {
  exchange_rate: i128;
  fee_treasury: string;
  protocol_fee_accrued: i128;
  protocol_fee_rate: u32;
  total_stxlm_minted: i128;
  total_xlm_staked: i128;
  validator_address: string;
}

export type UnbondStatus = {tag: "Pending", values: void} | {tag: "Claimed", values: void};


export interface UnbondRequest {
  ready_at: u64;
  requested_at: u64;
  status: UnbondStatus;
  stxlm_amount: i128;
  xlm_amount: i128;
}





export interface Client {
  /**
   * Construct and simulate a initialize transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  initialize: ({admin, fee_treasury, native_token, stxlm_token, validator_address, protocol_fee_rate}: {admin: string, fee_treasury: string, native_token: string, stxlm_token: string, validator_address: string, protocol_fee_rate: u32}, options?: MethodOptions) => Promise<AssembledTransaction<Result<void>>>

  /**
   * Construct and simulate a deposit_xlm transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  deposit_xlm: ({user, amount}: {user: string, amount: i128}, options?: MethodOptions) => Promise<AssembledTransaction<Result<i128>>>

  /**
   * Construct and simulate a claim_rewards transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  claim_rewards: ({reward_amount}: {reward_amount: i128}, options?: MethodOptions) => Promise<AssembledTransaction<Result<readonly [i128, i128]>>>

  /**
   * Construct and simulate a request_unbond transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  request_unbond: ({user, stxlm_amount}: {user: string, stxlm_amount: i128}, options?: MethodOptions) => Promise<AssembledTransaction<Result<i128>>>

  /**
   * Construct and simulate a complete_unbond transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  complete_unbond: ({user}: {user: string}, options?: MethodOptions) => Promise<AssembledTransaction<Result<i128>>>

  /**
   * Construct and simulate a get_user_unbond transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  get_user_unbond: ({user}: {user: string}, options?: MethodOptions) => Promise<AssembledTransaction<Option<UnbondRequest>>>

  /**
   * Construct and simulate a get_vault_state transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  get_vault_state: (options?: MethodOptions) => Promise<AssembledTransaction<Result<VaultState>>>

  /**
   * Construct and simulate a set_fee_treasury transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  set_fee_treasury: ({new_treasury}: {new_treasury: string}, options?: MethodOptions) => Promise<AssembledTransaction<Result<void>>>

  /**
   * Construct and simulate a get_exchange_rate transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  get_exchange_rate: (options?: MethodOptions) => Promise<AssembledTransaction<i128>>

  /**
   * Construct and simulate a collect_protocol_fees transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  collect_protocol_fees: (options?: MethodOptions) => Promise<AssembledTransaction<Result<i128>>>

}
export class Client extends ContractClient {
  static async deploy<T = Client>(
    /** Options for initializing a Client as well as for calling a method, with extras specific to deploying. */
    options: MethodOptions &
      Omit<ContractClientOptions, "contractId"> & {
        /** The hash of the Wasm blob, which must already be installed on-chain. */
        wasmHash: Buffer | string;
        /** Salt used to generate the contract's ID. Passed through to {@link Operation.createCustomContract}. Default: random. */
        salt?: Buffer | Uint8Array;
        /** The format used to decode `wasmHash`, if it's provided as a string. */
        format?: "hex" | "base64";
      }
  ): Promise<AssembledTransaction<T>> {
    return ContractClient.deploy(null, options)
  }
  constructor(public readonly options: ContractClientOptions) {
    super(
      new ContractSpec([ "AAAABAAAAAAAAAAAAAAABUVycm9yAAAAAAAACQAAAAAAAAASQWxyZWFkeUluaXRpYWxpemVkAAAAAAABAAAAAAAAAA5Ob3RJbml0aWFsaXplZAAAAAAAAgAAAAAAAAANSW52YWxpZEFtb3VudAAAAAAAAAMAAAAAAAAAFFVuYm9uZEFscmVhZHlQZW5kaW5nAAAABAAAAAAAAAANTm9VbmJvbmRGb3VuZAAAAAAAAAUAAAAAAAAAFFVuYm9uZEFscmVhZHlDbGFpbWVkAAAABgAAAAAAAAAOVW5ib25kTm90UmVhZHkAAAAAAAcAAAAAAAAAEE5vdGhpbmdUb0NvbGxlY3QAAAAIAAAAAAAAAApOb1N0YWtlWWV0AAAAAAAJ",
        "AAAABQAAAAAAAAAAAAAACURlcG9zaXRlZAAAAAAAAAEAAAAJZGVwb3NpdGVkAAAAAAAABAAAAAAAAAAEdXNlcgAAABMAAAABAAAAAAAAAAp4bG1fYW1vdW50AAAAAAALAAAAAAAAAAAAAAAMc3R4bG1fbWludGVkAAAACwAAAAAAAAAAAAAADWV4Y2hhbmdlX3JhdGUAAAAAAAALAAAAAAAAAAI=",
        "AAAAAQAAAAAAAAAAAAAAClZhdWx0U3RhdGUAAAAAAAcAAAAAAAAADWV4Y2hhbmdlX3JhdGUAAAAAAAALAAAAAAAAAAxmZWVfdHJlYXN1cnkAAAATAAAAAAAAABRwcm90b2NvbF9mZWVfYWNjcnVlZAAAAAsAAAAAAAAAEXByb3RvY29sX2ZlZV9yYXRlAAAAAAAABAAAAAAAAAASdG90YWxfc3R4bG1fbWludGVkAAAAAAALAAAAAAAAABB0b3RhbF94bG1fc3Rha2VkAAAACwAAAAAAAAARdmFsaWRhdG9yX2FkZHJlc3MAAAAAAAAT",
        "AAAAAgAAAAAAAAAAAAAADFVuYm9uZFN0YXR1cwAAAAIAAAAAAAAAAAAAAAdQZW5kaW5nAAAAAAAAAAAAAAAAB0NsYWltZWQA",
        "AAAAAQAAAAAAAAAAAAAADVVuYm9uZFJlcXVlc3QAAAAAAAAFAAAAAAAAAAhyZWFkeV9hdAAAAAYAAAAAAAAADHJlcXVlc3RlZF9hdAAAAAYAAAAAAAAABnN0YXR1cwAAAAAH0AAAAAxVbmJvbmRTdGF0dXMAAAAAAAAADHN0eGxtX2Ftb3VudAAAAAsAAAAAAAAACnhsbV9hbW91bnQAAAAAAAs=",
        "AAAABQAAAAAAAAAAAAAADUZlZXNDb2xsZWN0ZWQAAAAAAAABAAAADmZlZXNfY29sbGVjdGVkAAAAAAACAAAAAAAAAAZhbW91bnQAAAAAAAsAAAAAAAAAAAAAAAlyZWNpcGllbnQAAAAAAAATAAAAAAAAAAI=",
        "AAAABQAAAAAAAAAAAAAADVVuYm9uZENsYWltZWQAAAAAAAABAAAADnVuYm9uZF9jbGFpbWVkAAAAAAACAAAAAAAAAAR1c2VyAAAAEwAAAAEAAAAAAAAACnhsbV9hbW91bnQAAAAAAAsAAAAAAAAAAg==",
        "AAAABQAAAAAAAAAAAAAADlJld2FyZHNDbGFpbWVkAAAAAAABAAAAD3Jld2FyZHNfY2xhaW1lZAAAAAADAAAAAAAAAA1yZXdhcmRfYW1vdW50AAAAAAAACwAAAAAAAAAAAAAACmZlZV9hbW91bnQAAAAAAAsAAAAAAAAAAAAAAA1leGNoYW5nZV9yYXRlAAAAAAAACwAAAAAAAAAC",
        "AAAABQAAAAAAAAAAAAAAD1VuYm9uZFJlcXVlc3RlZAAAAAABAAAAEHVuYm9uZF9yZXF1ZXN0ZWQAAAAEAAAAAAAAAAR1c2VyAAAAEwAAAAEAAAAAAAAADHN0eGxtX2Ftb3VudAAAAAsAAAAAAAAAAAAAAAp4bG1fYW1vdW50AAAAAAALAAAAAAAAAAAAAAAIcmVhZHlfYXQAAAAGAAAAAAAAAAI=",
        "AAAAAAAAAAAAAAAKaW5pdGlhbGl6ZQAAAAAABgAAAAAAAAAFYWRtaW4AAAAAAAATAAAAAAAAAAxmZWVfdHJlYXN1cnkAAAATAAAAAAAAAAxuYXRpdmVfdG9rZW4AAAATAAAAAAAAAAtzdHhsbV90b2tlbgAAAAATAAAAAAAAABF2YWxpZGF0b3JfYWRkcmVzcwAAAAAAABMAAAAAAAAAEXByb3RvY29sX2ZlZV9yYXRlAAAAAAAABAAAAAEAAAPpAAAAAgAAAAM=",
        "AAAAAAAAAAAAAAALZGVwb3NpdF94bG0AAAAAAgAAAAAAAAAEdXNlcgAAABMAAAAAAAAABmFtb3VudAAAAAAACwAAAAEAAAPpAAAACwAAAAM=",
        "AAAAAAAAAAAAAAANY2xhaW1fcmV3YXJkcwAAAAAAAAEAAAAAAAAADXJld2FyZF9hbW91bnQAAAAAAAALAAAAAQAAA+kAAAPtAAAAAgAAAAsAAAALAAAAAw==",
        "AAAAAAAAAAAAAAAOcmVxdWVzdF91bmJvbmQAAAAAAAIAAAAAAAAABHVzZXIAAAATAAAAAAAAAAxzdHhsbV9hbW91bnQAAAALAAAAAQAAA+kAAAALAAAAAw==",
        "AAAAAAAAAAAAAAAPY29tcGxldGVfdW5ib25kAAAAAAEAAAAAAAAABHVzZXIAAAATAAAAAQAAA+kAAAALAAAAAw==",
        "AAAAAAAAAAAAAAAPZ2V0X3VzZXJfdW5ib25kAAAAAAEAAAAAAAAABHVzZXIAAAATAAAAAQAAA+gAAAfQAAAADVVuYm9uZFJlcXVlc3QAAAA=",
        "AAAAAAAAAAAAAAAPZ2V0X3ZhdWx0X3N0YXRlAAAAAAAAAAABAAAD6QAAB9AAAAAKVmF1bHRTdGF0ZQAAAAAAAw==",
        "AAAAAAAAAAAAAAAQc2V0X2ZlZV90cmVhc3VyeQAAAAEAAAAAAAAADG5ld190cmVhc3VyeQAAABMAAAABAAAD6QAAAAIAAAAD",
        "AAAAAAAAAAAAAAARZ2V0X2V4Y2hhbmdlX3JhdGUAAAAAAAAAAAAAAQAAAAs=",
        "AAAAAAAAAAAAAAAVY29sbGVjdF9wcm90b2NvbF9mZWVzAAAAAAAAAAAAAAEAAAPpAAAACwAAAAM=" ]),
      options
    )
  }
  public readonly fromJSON = {
    initialize: this.txFromJSON<Result<void>>,
        deposit_xlm: this.txFromJSON<Result<i128>>,
        claim_rewards: this.txFromJSON<Result<readonly [i128, i128]>>,
        request_unbond: this.txFromJSON<Result<i128>>,
        complete_unbond: this.txFromJSON<Result<i128>>,
        get_user_unbond: this.txFromJSON<Option<UnbondRequest>>,
        get_vault_state: this.txFromJSON<Result<VaultState>>,
        set_fee_treasury: this.txFromJSON<Result<void>>,
        get_exchange_rate: this.txFromJSON<i128>,
        collect_protocol_fees: this.txFromJSON<Result<i128>>
  }
}