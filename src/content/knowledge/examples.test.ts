import { createRequire } from "node:module";
import { Script, createContext } from "node:vm";
import { describe, expect, it } from "vitest";
import ts from "typescript";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { getConcept } from "./catalog";

const example = (id: string) => getConcept(id)!.example.code;

describe("authored executable examples", () => {
  it("includes every partially visible fixed-height row and clamps bounds", () => {
    const range = new Function("scrollTop", "viewportHeight", "rowHeight", "overscan", "items", `${example("fe-windowing")}\nreturn { start, end, visibleItems };`) as (scroll: number, height: number, row: number, overscan: number, items: number[]) => { start: number; end: number; visibleItems: number[] };
    const items = Array.from({ length: 8 }, (_, i) => i);
    for (const scroll of [0, 1, 29, 30, 31, 229, 240, 300]) for (const height of [0, 1, 30, 31, 90]) for (const overscan of [0, 2]) {
      const actual = range(scroll, height, 30, overscan, items);
      expect(actual.start).toBeGreaterThanOrEqual(0);
      expect(actual.end).toBeLessThanOrEqual(items.length);
      expect(actual.start).toBeLessThanOrEqual(actual.end);
      for (const i of items) if (height > 0 && i * 30 < scroll + height && (i + 1) * 30 > scroll) expect(actual.visibleItems).toContain(i);
    }
    expect(range(1, 30, 30, 0, items).visibleItems).toEqual([0, 1]);
    expect(range(30, 30, 30, 0, items).visibleItems).toEqual([1]);
  });
  it("runs the closure example against one shared and one fresh environment", () => {
    const logs: unknown[][] = [];
    const context = createContext({ console: { log: (...values: unknown[]) => logs.push(values) } });
    new Script(`${example("js-scope")}\nconsole.log(next(), counter()());`).runInContext(context);
    expect(logs).toEqual([[1, 2], [3, 1]]);
  });
  it("renders the complete memo/useMemo example with filtered props", () => {
    const source = ts.transpileModule(example("react-performance"), { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX } }).outputText;
    const exports: { default?: React.ComponentType<{ items: { id: number; name: string }[]; query: string }> } = {};
    new Script(source).runInNewContext({ exports, require: createRequire(import.meta.url) });
    const html = renderToStaticMarkup(createElement(exports.default!, { items: [{ id: 1, name: "apple" }, { id: 2, name: "pear" }], query: "app" }));
    expect(html).toBe("<ul><li>apple</li></ul>");
  });
  it("typechecks all union cases and rejects an omitted case at assertNever", () => {
    function diagnostics(source: string) {
      const path = "/knowledge-example.ts";
      const options: ts.CompilerOptions = { strict: true, noEmit: true, skipLibCheck: true, target: ts.ScriptTarget.ES2022, types: [] };
      const host = ts.createCompilerHost(options);
      const getSourceFile = host.getSourceFile.bind(host);
      host.getSourceFile = (name, version, onError, shouldCreate) => name === path ? ts.createSourceFile(path, source, version, true) : getSourceFile(name, version, onError, shouldCreate);
      return ts.getPreEmitDiagnostics(ts.createProgram([path], options, host));
    }
    const code = example("ts-generics");
    expect(diagnostics(code).map((d) => ts.flattenDiagnosticMessageText(d.messageText, "\n"))).toEqual([]);
    expect(diagnostics(code.replace('    case "error": return result.message;\n', "")).some((d) => d.code === 2345)).toBe(true);
  });
});
