import type { InferOutput, StandardSchemaV1 } from "./standard-schema.js";

export type Env<TEnvKeys extends EnvKeys> = {
  [K in keyof TEnvKeys]: InferOutput<TEnvKeys[K]>;
};

export type EnvKeys = Record<string, StandardSchemaV1>;

export type EnvRecord = object;

export type Options = {
  clientPrefix?: string;
  /**
   * @deprecated Has no effect. Values are typed as `unknown` when
   * `skipValidation` is the literal `true`.
   */
  debug?: {
    skipValidationWarning?: boolean;
  };
  /**
   * Treat empty strings, such as `PORT=` in a `.env` file, as missing, so
   * defaults and optional schemas apply. Off by default.
   */
  emptyStringAsUndefined?: boolean;
  /** Collect all schema validation issues, or stop at the first (default). */
  errorMode?: "all" | "first";
  isServer?: boolean;
  /**
   * Return raw values without parsing them. A literal `true` types every value
   * as `unknown`. A condition keeps the parsed types, which are only accurate
   * when validation runs.
   */
  skipValidation?: boolean;
};

type OptionValue<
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

/**
 * Models client-prefix filtering. Keys without the prefix are `undefined` on
 * the client, and possibly `undefined` when the runtime is only known later.
 * Distributes over the prefix, so a union covers every possible result.
 */
type FilteredEnv<
  TEnv,
  TClientPrefix extends string | undefined,
  TIsServer extends boolean | undefined,
> = TClientPrefix extends undefined
  ? TEnv
  : {
      [K in keyof TEnv]: string extends TClientPrefix
        ? TEnv[K] | undefined
        : K extends `${TClientPrefix}${string}`
          ? TEnv[K]
          : IsExactly<TIsServer, false> extends true
            ? undefined
            : TEnv[K] | undefined;
    };

type EnvForOneOptions<TEnv, TOptions extends Options | undefined> =
  IsExactly<OptionValue<TOptions, "isServer">, true> extends true
    ? TEnv
    : FilteredEnv<
        TEnv,
        OptionValue<TOptions, "clientPrefix">,
        OptionValue<TOptions, "isServer">
      >;

export type EnvForOptions<
  TEnvKeys extends EnvKeys,
  TOptions extends Options | undefined,
> = TOptions extends Options | undefined
  ? EnvForOneOptions<
      IsExactly<OptionValue<TOptions, "skipValidation">, true> extends true
        ? UnvalidatedEnv<TEnvKeys>
        : Env<TEnvKeys>,
      TOptions
    >
  : never;
