import { fileURLToPath } from "node:url";
import ts from "typescript";
import { expect, it } from "vitest";

const files = [
  "./extends.test.ts",
  "./presets.test.ts",
  "./refine.test.ts",
  "../runtime/next/__tests__/next.test.ts",
].map((path) => fileURLToPath(new URL(path, import.meta.url)));

/** Next.js generates a `tsconfig.json` without `strict` for some projects. */
it("infers the same types without strict", { timeout: 30_000 }, () => {
  const program = ts.createProgram(files, {
    module: ts.ModuleKind.NodeNext,
    noEmit: true,
    skipLibCheck: true,
    strict: false,
    target: ts.ScriptTarget.ESNext,
    types: ["node"],
  });
  const errors = files
    .flatMap((file) =>
      program.getSemanticDiagnostics(program.getSourceFile(file))
    )
    .map(({ messageText }) =>
      ts.flattenDiagnosticMessageText(messageText, "\n")
    );

  expect(errors).toEqual([]);
});
