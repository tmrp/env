import type { InferOutput, StandardSchemaV1 } from "./standard-schema.js";

export type Env<TEnvKeys extends EnvKeys> = {
  [K in keyof TEnvKeys]: InferOutput<TEnvKeys[K]>;
};

export type EnvKeys = Record<string, StandardSchemaV1>;

export type EnvRecord = object;

/** The variable names of a schema object. */
export type EnvKey<TEnvKeys extends EnvKeys> = Extract<keyof TEnvKeys, string>;

export type Options<TKey extends string = string> = {
  /**
   * One or more prefixes of variables that client code can read. Other
   * variables throw when they are read on the client, unless they are `shared`.
   */
  clientPrefix?: readonly string[] | string;
  /**
   * @deprecated Has no effect. Values are typed as `unknown` when
   * `skipValidation` is the literal `true`.
   */
  debug?: {
    skipValidationWarning?: boolean;
  };
  /**
   * Treat empty strings, such as `PORT=` in a `.env` file, as missing, so
   * defaults and optional schemas apply. On by default. Pass `false` to give
   * empty strings to the schemas.
   */
  emptyStringAsUndefined?: boolean;
  /** Collect all schema validation issues, or stop at the first (default). */
  errorMode?: "all" | "first";
  /**
   * Env objects from other creators, to include their variables. Later ones
   * override earlier ones, and your own variables override them all. They keep
   * the values and client access they were created with.
   */
  extends?: readonly EnvRecord[];
  /** Whether this is the server. Defaults to whether `window` is absent. */
  isServer?: boolean;
  /**
   * Variables whose errors omit reader and validator details. This does not
   * change their values or which variables client code can read.
   */
  sensitive?: readonly TKey[];
  /**
   * Variables without a client prefix that client code can also read, such as
   * `NODE_ENV`. Without `clientPrefix`, client code can read only these.
   */
  shared?: readonly TKey[];
  /**
   * Return raw values without parsing them. A literal `true` types every value
   * as `unknown`. A condition keeps the parsed types, which are only accurate
   * when validation runs. Server variables are `undefined` on the client.
   */
  skipValidation?: boolean;
};

export type OptionValue<
  TOptions extends Options | undefined,
  TKey extends keyof Options,
> = TOptions extends undefined
  ? undefined
  : TKey extends keyof TOptions
    ? TOptions[TKey]
    : undefined;

/**
 * Compares in both directions so `boolean` and `undefined` do not count as
 * `true`. Without `strict`, `undefined` is assignable to `true`, so a one-way
 * check would match omitted options.
 */
type IsExactly<T, U> = [T, U] extends [U, T] ? true : false;

type UnvalidatedEnv<TEnvKeys extends EnvKeys> = {
  [K in keyof TEnvKeys]: unknown;
};

/** Checks for `undefined` first, as it matches any type without `strict`. */
export type ElementOf<T> =
  IsExactly<T, undefined> extends true
    ? undefined
    : T extends ReadonlyArray<infer TElement>
      ? TElement
      : T;

/** False when an option is absent, or might be. */
type IsSet<T> =
  IsExactly<T, undefined> extends true
    ? false
    : [T] extends [string]
      ? true
      : false;

/**
 * The values that client code can read. Nothing is filtered when it is not
 * certain that `clientPrefix` or `shared` is set.
 */
type ClientEnv<TEnv, TPrefix, TShared> = true extends
  IsSet<TPrefix> | IsSet<TShared>
  ? {
      [
        K in keyof TEnv as K extends
          `${Extract<TPrefix, string>}${string}` | Extract<TShared, string>
          ? K
          : never
      ]: TEnv[K];
    }
  : TEnv;

/**
 * Server values are left out only when this is certainly the client. Otherwise
 * they keep their type, because reading them returns the value or throws.
 */
type EnvForOneOptions<TEnv, TOptions extends Options | undefined> =
  IsExactly<OptionValue<TOptions, "isServer">, false> extends true
    ? ClientEnv<
        TEnv,
        ElementOf<OptionValue<TOptions, "clientPrefix">>,
        ElementOf<OptionValue<TOptions, "shared">>
      >
    : TEnv;

/** Combines env types from first to last. Values of an array might be absent. */
type MergedEnvs<TEnvs> = TEnvs extends readonly [...infer TRest, infer TLast]
  ? Omit<MergedEnvs<TRest>, keyof TLast> & TLast
  : TEnvs extends readonly []
    ? unknown
    : Partial<ElementOf<TEnvs>>;

/** Adds the variables of extended envs that `TKey` does not override. */
type WithExtended<TEnv, TEnvs, TKey extends PropertyKey> =
  IsExactly<TEnvs, undefined> extends true
    ? TEnv
    : Simplify<Omit<MergedEnvs<TEnvs>, TKey> & TEnv>;

type Simplify<T> = { [K in keyof T]: T[K] };

export type EnvForOptions<
  TEnvKeys extends EnvKeys,
  TOptions extends Options | undefined,
> = TOptions extends Options | undefined
  ? WithExtended<
      EnvForOneOptions<
        IsExactly<OptionValue<TOptions, "skipValidation">, true> extends true
          ? UnvalidatedEnv<TEnvKeys>
          : Env<TEnvKeys>,
        TOptions
      >,
      OptionValue<TOptions, "extends">,
      keyof TEnvKeys
    >
  : never;
