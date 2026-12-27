import { expect, it } from "vitest";
import { createRequestWindow } from "./requestWindow";

it("keeps budgets separate and returns remaining seconds", () => {
  const take = createRequestWindow(1, 60_000);
  expect(take("A", 0)).toBe(0);
  expect(take("B", 1)).toBe(0);
  expect(take("A", 59_999)).toBe(1);
  expect(take("A", 60_000)).toBe(0);
  expect(take("B", 60_000)).toBe(1);
});

it("frees expired entries without evicting active clients at capacity", () => {
  const take = createRequestWindow(2, 5_000, 1);
  expect(take("A", 0)).toBe(0);
  expect(take("B", 1)).toBe(5);
  expect(take("A", 2)).toBe(0);
  expect(take("A", 3)).toBe(5);
  expect(take("B", 5_000)).toBe(0);
});
