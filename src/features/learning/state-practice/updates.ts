import type { Dispatch, SetStateAction } from "react";

// Each button invokes one of these functions in its React click handler.
export function replaceThree(count: number, setCount: Dispatch<SetStateAction<number>>) {
  setCount(count + 1);
  setCount(count + 1);
  setCount(count + 1);
}

export function updateThree(setCount: Dispatch<SetStateAction<number>>) {
  setCount(n => n + 1);
  setCount(n => n + 1);
  setCount(n => n + 1);
}
