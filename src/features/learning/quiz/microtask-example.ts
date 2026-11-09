export function microtaskExample(log: (value: string) => void) {
  log("A");
  Promise.resolve().then(() => {
    log("B");
  });
  log("C");
}
