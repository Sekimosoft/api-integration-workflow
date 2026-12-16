import { duration, now, id } from "./kit";
export type Mapping = { from: string; to: string; rule: string };
export type Flow = { name: string; id: string; maps: Mapping[] };
export type Run = {
  flow: string;
  name: string;
  key: string;
  input: string;
  output: Record<string, unknown>;
  status: string;
  steps: string[];
  ms: number;
  at: string;
  attempt: number;
};
export function transform(input: string, maps: Mapping[]) {
  const raw = parseJson(input);
  if (!raw || Array.isArray(raw) || typeof raw !== "object")
    throw Error("Expected one JSON object");
  const out: Record<string, unknown> = Object.create(null);
  if (!maps.length) throw Error("Add a mapping");
  for (const { from, to, rule } of maps) {
    if (
      !from.trim() ||
      !to.trim() ||
      to !== to.trim() ||
      Object.hasOwn(out, to)
    )
      throw Error("Provide source and unique output keys");
    const v = raw[from];
    if (
      !Object.hasOwn(raw, from) ||
      v === null ||
      typeof v === "object" ||
      !String(v).trim()
    )
      throw Error("Missing or invalid: " + from);
    const s = String(v).trim();
    if (rule === "Number" && !Number.isFinite(Number(s)))
      throw Error(from + " must be numeric");
    if (rule === "Email" && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(s))
      throw Error("Invalid email");
    out[to] =
      rule === "Number"
        ? Number(s)
        : rule === "Uppercase"
          ? s.toUpperCase()
          : rule === "Lowercase" || rule === "Email"
            ? s.toLowerCase()
            : rule === "Trim"
              ? s
              : v;
  }
  return out;
}
export function execute(
  flow: Flow,
  input: string,
  key: string,
  runs: Run[],
  fail: boolean,
  retry = false,
) {
  const start = performance.now();
  key = key.trim();
  if (!key) throw Error("Provide an execution key");
  const prior = runs.filter((r) => r.flow === flow.id && r.key === key);
  if (prior.length && !retry)
    throw Error("Duplicate key blocked. Use a new key or retry a failed run.");
  if (retry && (!prior.length || prior[0].status !== "Failed"))
    throw Error("Retry unavailable");
  const steps: string[] = [];
  let output: Record<string, unknown> = {},
    status = "Success";
  try {
    output = transform(input, flow.maps);
    steps.push(
      "Validated input",
      "Mapped " + Object.keys(output).length + " fields",
    );
    const sent = prior.some((r) => r.steps.includes("Mock CRM accepted"));
    if (sent && JSON.stringify(prior[0].output) !== JSON.stringify(output))
      throw Error("Mapping changed. Use a new key.");
    steps.push(sent ? "CRM already completed" : "Mock CRM accepted");
    if (fail) throw Error("Mock notification timed out");
    steps.push("Mock notification delivered");
  } catch (e) {
    steps.push((e as Error).message);
    status = "Failed";
  }
  return {
    flow: flow.id,
    name: flow.name,
    key,
    input,
    output,
    status,
    steps,
    ms: duration(start),
    at: now(),
    attempt: prior.length + 1,
  };
}

function parseJson(value:string){
  try {return JSON.parse(value)} catch {throw Error("Invalid JSON")}
}
