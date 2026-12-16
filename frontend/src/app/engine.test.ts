import { it, expect } from "vitest";
import { transform, execute } from "./engine";
const f = {
  name: "Lead",
  id: "a",
  maps: [{ from: "qty", to: "total", rule: "Number" }],
};
it("maps and validates", () => {
  expect(transform('{"qty":"4"}', f.maps).total).toBe(4);
  expect(() => transform("{}", f.maps)).toThrow();
  expect(() => transform('{"qty":1}', [...f.maps, ...f.maps])).toThrow();
});
it("rejects duplicates and retries only outstanding work", () => {
  const a = execute(f, '{"qty":1}', "x", [], true);
  expect(a.status).toBe("Failed");
  expect(() => execute(f, a.input, "x", [a], false)).toThrow();
  const b = execute(f, a.input, "x", [a], false, true);
  expect(b.steps).toContain("CRM already completed");
  expect(b.status).toBe("Success");
});
