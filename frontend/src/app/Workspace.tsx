"use client";
import {useCopy} from "@/lib/workspace-ja";
import { useState } from "react";
import { Field, Metrics, Exports, useStore, pretty, id, pct } from "./kit";
import { execute, transform, type Flow, type Run } from "./engine";
const sample = pretty({
  name: " Willow Labs ",
  email: "TEAM@example.invalid",
  amount: "2400",
});
function seed() {
  const flow: Flow = {
    id: id(),
    name: "Qualified lead → CRM",
    maps: [
      { from: "name", to: "company", rule: "Trim" },
      { from: "email", to: "contact", rule: "Email" },
      { from: "amount", to: "value", rule: "Number" },
    ],
  };
  return {
    flows: [flow],
    runs: [
      execute(flow, sample, "demo-02", [], true),
      execute(flow, sample, "demo-01", [], false),
    ] as Run[],
  };
}
export default function Workspace() {
  const tr=useCopy();
  const { state, save, fail, panel } = useStore("integration.v2", seed);
  const [draft, edit] = useState<Flow | null>(null),
    [input, setInput] = useState(sample),
    [key, setKey] = useState("demo-03"),
    [mode, setMode] = useState("Success"),
    [search, query] = useState(""),
    [filter, select] = useState("All");
  if (!state) return panel;
  const { flows, runs } = state,
    flow = draft ?? flows[0];
  const seedId = runs.find(r => r.key === "demo-01" && r.name === "Qualified lead → CRM")?.flow;
  const displayName = (id:string,name:string) => id === seedId && name === "Qualified lead → CRM" ? tr(name) : name;
  const rows = runs.filter(
    (r) =>
      (filter === "All" || r.status === filter) &&
      (pretty(r) + " " + displayName(r.flow,r.name)).toLowerCase().includes(search.toLowerCase()),
  );
  const good = rows.filter((r) => r.status === "Success").length;
  let preview = "";
  try {
    if (flow) preview = pretty(transform(input, flow.maps));
  } catch (e) {
    preview = tr((e as Error).message);
  }
  function run(r?: Run) {
    try {
      const f = r
        ? flows.find((x) => x.id === r.flow)
        : flows.find((x) => x.id === flow?.id);
      if (!f || (!r && pretty(f) !== pretty(flow)))
        throw Error("Save the workflow first");
      const result = execute(
        f,
        r ? r.input : input,
        r ? r.key : key,
        runs,
        !r && mode === "Notification timeout",
        !!r,
      );
      if (
        save(
          { flows, runs: [result, ...runs] },
          tr(result.status) + " · " + result.steps.map(tr).join(" → "),
        )
      ) {
        query("");
        select("All");
      }
    } catch (e) {
      fail((e as Error).message);
    }
  }
  return (
    <>
      {panel}
      <Metrics
        items={{
          "Filtered runs": rows.length,
          "Success rate": pct(good, rows.length),
          "Failure rate": pct(rows.length - good, rows.length),
          "Avg. duration": rows.length
            ? (rows.reduce((a, r) => a + r.ms, 0) / rows.length).toFixed(3) +
              " ms"
            : "—",
        }}
      />
      <div className="grid">
        <section>
          <div className="pair">
            <h2>{tr("Workflows ·")} {flows.length}</h2>
            <button
              onClick={() =>
                edit({
                  name: "",
                  id: id(),
                  maps: [{ from: "", to: "", rule: "Copy" }],
                })
              }
            >
              {tr("New workflow")} </button>
          </div>
          {flows.map((f) => (
            <div className="row" key={f.id}>
              <b>{displayName(f.id,f.name)}</b>
              <div className="bar">
                <button onClick={() => edit(f)}>{tr("Edit")}</button>
                <button
                  className="light"
                  onClick={() => {
                    const copy = { ...f, id: id(), name: displayName(f.id, f.name) + tr(" copy") };
                    if (
                      save({ ...state, flows: [copy, ...flows] }, "Duplicated")
                    )
                      edit(copy);
                  }}
                >
                  {tr("Duplicate")} </button>
                <button
                  className="light"
                  onClick={() => {
                    if (
                      confirm(tr("Delete workflow and retain history?")) &&
                      save(
                        { ...state, flows: flows.filter((x) => x.id !== f.id) },
                        "Deleted",
                      )
                    )
                      edit(null);
                  }}
                >
                  {tr("Delete")} </button>
              </div>
            </div>
          ))}
          {flow && (
            <>
              <Field
                label="Workflow name"
                value={flow.name}
                set={(name) => edit({ ...flow, name })}
              />
              {flow.maps.map((m, i) => (
                <div key={i} className="fields">
                  {(["from", "to", "rule"] as const).map((k) => (
                    <Field
                      key={k}
                      label={k}
                      value={m[k]}
                      options={
                        k === "rule"
                          ? [
                              "Copy",
                              "Trim",
                              "Uppercase",
                              "Lowercase",
                              "Number",
                              "Email",
                            ]
                          : undefined
                      }
                      set={(v) =>
                        edit({
                          ...flow,
                          maps: flow.maps.map((x, j) =>
                            i === j ? { ...x, [k]: v } : x,
                          ),
                        })
                      }
                    />
                  ))}
                  <button
                    className="light"
                    onClick={() =>
                      edit({
                        ...flow,
                        maps: flow.maps.filter((_, j) => i !== j),
                      })
                    }
                  >
                    {tr("Remove field")} </button>
                </div>
              ))}
              <div className="bar">
                <button
                  className="light"
                  onClick={() =>
                    edit({
                      ...flow,
                      maps: [...flow.maps, { from: "", to: "", rule: "Copy" }],
                    })
                  }
                >
                  {tr("Add mapping")} </button>
                <button
                  onClick={() => {
                    if (
                      !flow.name.trim() ||
                      !flow.maps.length ||
                      flow.maps.some(
                        (m) =>
                          !m.from.trim() ||
                          !m.to.trim() ||
                          m.to.trim() !== m.to,
                      ) ||
                      new Set(flow.maps.map((m) => m.to)).size !==
                        flow.maps.length
                    )
                      return fail("Name and valid, unique mappings required");
                    save(
                      {
                        ...state,
                        flows: [flow, ...flows.filter((f) => f.id !== flow.id)],
                      },
                      "Workflow saved",
                    );
                  }}
                >
                  {tr("Save workflow")} </button>
              </div>
            </>
          )}
        </section>
        <section>
          <h2>{tr("Run ·")} {flow?.name ? displayName(flow.id,flow.name) : tr("Select a workflow")}</h2>
          <label>
            {tr("JSON input")} <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
            />
          </label>
          <div className="fields">
            <Field label="Execution key" value={key} set={setKey} />
            <Field
              label="Mock delivery"
              value={mode}
              set={setMode}
              options={["Success", "Notification timeout"]}
            />
          </div>
          <b>{tr("Output preview")}</b>
          <pre>{preview}</pre>
          <div className="bar">
            <button disabled={!flow} onClick={() => run()}>
              {tr("Execute workflow")} </button>
            <button
              className="light"
              onClick={() => {
                setInput(sample);
                setKey(id());
                setMode("Success");
              }}
            >
              {tr("Load sample & new key")} </button>
          </div>
          <p className="hint">
            {tr("Retry reuses the saved input with the current mapping and a responsive mock. Completed CRM steps are skipped.")} </p>
        </section>
      </div>
      <section>
        <h2>{tr("Execution history")}</h2>
        <div className="fields">
          <Field label="Search runs" value={search} set={query} />
          <Field
            label="Status"
            value={filter}
            set={select}
            options={["All", "Success", "Failed"]}
          />
        </div>
        <Exports name="runs" rows={rows} />
        {rows.map((r, i) => (
          <div className="row" key={i}>
            <div className="pair">
              <b>
                {displayName(r.flow,r.name)} · {r.key} · #{r.attempt}
              </b>
              <b className={r.status === "Failed" ? "bad" : "ok"}>{tr(r.status)}</b>
            </div>
            {r.steps.map(tr).join(" → ")}
            <details>
              <summary>
                {r.at} · {r.ms.toFixed(3)} {tr("ms · Payloads")} </summary>
              <pre>
                {r.input} → {pretty(r.output)}
              </pre>
            </details>
            {r.status === "Failed" &&
              runs.find((x) => x.flow === r.flow && x.key === r.key) === r &&
              flows.some((f) => f.id === r.flow) && (
                <button onClick={() => run(r)}>{tr("Retry")}</button>
              )}
          </div>
        ))}
      </section>
    </>
  );
}
