import { createRequire } from "node:module";
import { Script, createContext } from "node:vm";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";
import { describe, expect, it, vi } from "vitest";
import { getConcept } from "./catalog";

function execute(id: string, extra = "") {
  const logs: unknown[][] = [];
  const context = createContext({ console: { log: (...args: unknown[]) => logs.push(JSON.parse(JSON.stringify(args))) }, URL, setTimeout });
  new Script(getConcept(id)!.example.code + "\n" + extra).runInContext(context, { timeout: 1000 });
  return logs;
}

describe("beginner examples from authored source", () => {
  it.each([
    ["js-first-run", [[5]]],
    ["js-variables-basics", [[10000]]],
    ["js-types-basics", [[13], ["121"], [13], [true]]],
    ["js-conditions-basics", [["예매 가능"]]],
    ["js-loops-basics", [[1], [2], [3]]],
    ["js-functions-basics", [[10000]]],
    ["js-arrays-basics", [["A1"], [2], ["A1"], ["A2"]]],
    ["js-objects-basics", [["A1"], [10000]]],
    ["js-callbacks-basics", [[3]]],
    ["js-array-transform-basics", [[[2000, 4000, 6000]], [[2000, 3000]], [[1000, 2000, 3000]]]],
    ["net-first-request", [["example.org"], ["/concerts"], ["sat"]]],
  ] as const)("%s produces the described result", (id, expected) => expect(execute(id)).toEqual(expected));

  it("keeps the search algorithm correct for empty, absent and boundary values", () => {
    expect(execute("algo-first-search", 'console.log(contains([], "A1"), contains(["A1"], "X"), contains(["A1", "A2"], "A1"));')).toEqual([[true], [false, false, true]]);
  });
  it("runs the asynchronous example after the synchronous output", async () => {
    vi.useFakeTimers();
    try {
      const logs = execute("js-async-basics");
      expect(logs).toEqual([["시작"], ["다음 줄"]]);
      await vi.runAllTimersAsync();
      expect(logs).toEqual([["시작"], ["다음 줄"], ["예약한 작업"]]);
    } finally { vi.useRealTimers(); }
  });

  function diagnostics(source: string) {
    const filename = `${process.cwd()}/src/content/knowledge/__example.ts`;
    const options: ts.CompilerOptions = { strict: true, noEmit: true, skipLibCheck: true, target: ts.ScriptTarget.ES2022, types: [] };
    const host = ts.createCompilerHost(options);
    const read = host.getSourceFile.bind(host);
    host.getSourceFile = (name, version, onError, fresh) => name === filename ? ts.createSourceFile(filename, source + "\nexport {};", version, true) : read(name, version, onError, fresh);
    return ts.getPreEmitDiagnostics(ts.createProgram([filename], options, host));
  }
  it("typechecks the beginner TS and form validation examples and detects an invalid assignment", () => {
    for (const id of ["ts-first-types", "ts-functions-basics", "ts-objects-basics", "ts-unions-basics", "next-mutations-basics"]) {
      expect(diagnostics(getConcept(id)!.example.code), id).toEqual([]);
    }
    expect(diagnostics(getConcept("ts-first-types")!.example.code.replace('// count = "둘";', 'count = "둘";')).some(diagnostic => diagnostic.code === 2322)).toBe(true);
  });
  it.each([
    ["react-first-component", "주말 공연"], ["react-props-basics", "클래식"],
    ["react-lists-basics", "A2"], ["react-state-basics", "수량"], ["react-input-basics", "예매자"],
  ])("%s renders in a real React render environment", (id, text) => {
    const source = ts.transpileModule(getConcept(id)!.example.code, { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX } }).outputText;
    const exports: { default?: React.ComponentType } = {};
    new Script(source).runInNewContext({ exports, require: createRequire(import.meta.url) }, { timeout: 1000 });
    expect(renderToStaticMarkup(createElement(exports.default!))).toContain(text);
  });
});
