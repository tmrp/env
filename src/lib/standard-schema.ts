/**
 * The Standard Schema v1 interface, which Zod, Valibot, ArkType and other
 * validators implement. Copied from the spec, as it recommends, so the package
 * has no dependencies.
 *
 * @see https://standardschema.dev
 */
export type StandardSchemaV1<Input = unknown, Output = Input> = {
  readonly "~standard": {
    readonly types?:
      undefined | { readonly input: Input; readonly output: Output };
    readonly validate: (
      value: unknown
    ) => Promise<StandardResult<Output>> | StandardResult<Output>;
    readonly vendor: string;
    readonly version: 1;
  };
};

export type InferOutput<TSchema extends StandardSchemaV1> = NonNullable<
  TSchema["~standard"]["types"]
>["output"];

export type StandardIssue = {
  readonly message: string;
  readonly path?:
    ReadonlyArray<PropertyKey | { readonly key: PropertyKey }> | undefined;
};

type StandardResult<Output> =
  | { readonly issues: readonly StandardIssue[] }
  | { readonly issues?: undefined; readonly value: Output };
