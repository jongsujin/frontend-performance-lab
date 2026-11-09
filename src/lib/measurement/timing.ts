import type { Observation } from "../runs/types";

export const collected = <T>(value: T): Observation<T> => ({ status: "collected", value, reason: null });
export const missing = <T>(reason: string): Observation<T> => ({ status: "not-collected", value: null, reason });
export const abortError = () => new DOMException("실행을 중단했습니다.", "AbortError");
export function checkAbort(signal: AbortSignal) { if (signal.aborted) throw abortError(); }
export function yieldTask(): Promise<void> { return new Promise((resolve) => setTimeout(resolve, 0)); }

/** Names are owned by one sample. Never clear another experiment's entries. */
export class SampleTiming {
  private names: string[] = [];
  constructor(readonly prefix: string, private clock: Performance = performance) {}
  now() { return this.clock.now(); }
  record(label: string, start: number, end: number): number {
    const base = `fpl/${this.prefix}/${label}`;
    const a = `${base}/start`, b = `${base}/end`;
    this.clock.mark(a, { startTime: start });
    this.clock.mark(b, { startTime: end });
    this.clock.measure(base, a, b);
    this.names.push(base);
    return end - start;
  }
  measure<T>(label: string, operation: () => T): { value: T; ms: number } {
    const start = this.now();
    try {
      const value = operation();
      return { value, ms: this.record(label, start, this.now()) };
    } catch (error) {
      this.record(label, start, this.now());
      throw error;
    }
  }
  clear() {
    for (const name of this.names) {
      this.clock.clearMarks(`${name}/start`);
      this.clock.clearMarks(`${name}/end`);
      this.clock.clearMeasures(name);
    }
    this.names = [];
  }
}
