import { fileURLToPath } from "node:url";
import ts from "typescript";
import { expect, it } from "vitest";

/** Next.js generates a `tsconfig.json` without `strict` for some projects. */
it.each(["../runtime/next/__tests__/next.test.ts"])(
  "infers the same types without strict: %s",
  (path) => {
    const file = fileURLToPath(new URL(path, import.meta.url));
    const program = ts.createProgram([file], {
      module: ts.ModuleKind.NodeNext,
      noEmit: true,
      skipLibCheck: true,
      strict: false,
      target: ts.ScriptTarget.ESNext,
      types: ["node"],
    });
    const errors = program
      .getSemanticDiagnostics(program.getSourceFile(file))
      .map(({ messageText }) =>
        ts.flattenDiagnosticMessageText(messageText, "\n")
      );

    expect(errors).toEqual([]);
  },
  30_000
);
