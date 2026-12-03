// FairShare: calculator rules, published files and the read it shares with other sites.
// Run from app/:  node --test "src/fairshare/tests/*.test.mjs"
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { ActionRegistry } from "../runtime/actions.js";
import { AgentNetwork, validateNetwork } from "../runtime/kernel.js";
import { runAgent } from "../runtime/runner.js";
import { TraceBus } from "../runtime/trace.js";
import { ScriptedModel } from "./scripted_model.mjs";
import { splitCosts } from "../js/split.js";
import { registerActions } from "../site-actions.js";
import { registerActions as registerBridge } from "../bridge/bridge-actions.js";
import { App } from "../js/app.js";

const NETWORK = "fairshare_splitter";
const BASE = "http://localhost:8091";
const json = async (p) => JSON.parse(await readFile(new URL(`../${p}`, import.meta.url), "utf8"));
const sum = (r) => r.shares.reduce((a, s) => a + s.cents, 0);

test("income split is proportional and adds up to the cent", () => {
  const r = splitCosts({ total: 1800, method: "income", people: [{ label: "Person A", income: 6000 }, { label: "Person B", income: 3000 }] });
  assert.equal(r.ok, true);
  assert.deepEqual(r.shares.map((s) => s.amount), ["$1,200.00", "$600.00"]);
  assert.deepEqual(r.shares.map((s) => s.percentOfIncome), [20, 20]);
  assert.equal(sum(r), 180000);
});

test("rounding never loses or invents a cent", () => {
  const r = splitCosts({ total: 100, method: "equal", people: [{ label: "A" }, { label: "B" }, { label: "C" }] });
  assert.deepEqual(r.shares.map((s) => s.cents), [3334, 3333, 3333]);
  assert.equal(sum(r), 10000);
  const w = splitCosts({ total: 999.99, method: "weights", people: [{ label: "A", weight: 2 }, { label: "B", weight: 1 }, { label: "C", weight: 0 }] });
  assert.equal(sum(w), 99999);
  assert.equal(w.shares[2].cents, 0);
});

test("the calculator refuses bad input without computing", () => {
  assert.equal(splitCosts({ total: 0, method: "equal", people: [{ label: "A" }, { label: "B" }] }).field, "total");
  assert.equal(splitCosts({ total: 10, method: "equal", people: [{ label: "A" }] }).field, "people");
  assert.equal(splitCosts({ total: 10, method: "income", people: [{ label: "A", income: 0 }, { label: "B", income: 0 }] }).ok, false);
  assert.equal(splitCosts({ total: 10, method: "equal", people: [{ label: "A" }, { label: "a" }] }).ok, false);
  assert.equal(splitCosts({ total: 10, method: "magic", people: [{ label: "A" }, { label: "B" }] }).field, "method");
});

test("network and manifest are valid and match", async () => {
  const config = await json(`${NETWORK}.network.json`);
  const manifest = await json("agent-manifest.json");
  const network = new AgentNetwork(config, NETWORK);
  assert.deepEqual(validateNetwork(network).errors, []);
  assert.equal(network.findFrontMan(), manifest.networks[0].front_man);
  assert.deepEqual(config.metadata.sample_queries, manifest.networks[0].sample_queries);
  assert.equal(manifest.peer_policy.mode, "closed");
  assert.ok(!JSON.stringify(config).includes("TODO"));
});

test("the bridge shares only the pure split_costs read, with every site", async () => {
  const defs = [];
  await registerBridge({ register: defs.push.bind(defs) });
  assert.deepEqual(defs.map((d) => [d.name, d.effect, d.availability, d.callerOrigins]), [["split_costs", "read", "bridge", ["*"]]]);
  const bridgeManifest = await json("bridge/agent-manifest.json");
  assert.ok(JSON.stringify(bridgeManifest).includes("bridge-actions.js"));
  const r = defs[0].execute({ total: 1800, method: "income", people: [{ label: "Person A", income: 6000 }, { label: "Person B", income: 3000 }] });
  assert.equal(r.shares[0].amount, "$1,200.00");
});

test("the assistant splits through website_split_costs; show_split updates the page", async () => {
  const config = await json(`${NETWORK}.network.json`);
  const manifest = await json("agent-manifest.json");
  const network = new AgentNetwork(config, NETWORK);
  const registry = new ActionRegistry();
  await registerActions({ register: registry.register.bind(registry, { base: BASE, network: NETWORK }) });
  const names = registry.catalog({ base: BASE, network: NETWORK }).map((e) => e.name).sort();
  assert.deepEqual(names, [...manifest.actions.agentTools].sort());
  const args = { total: 1800, method: "income", people: [{ label: "Person A", income: 6000 }, { label: "Person B", income: 3000 }] };
  const model = new ScriptedModel([{ tool: "website_split_costs", arguments: args }, { text: "Person A pays $1,200.00." }]);
  const ctx = { network, manifest, actions: registry, baseOrigin: BASE, displayOrigin: "localhost:8091", trace: new TraceBus(), isTop: true, frontMan: network.findFrontMan(), history: [], llm: model, confirmWebsiteActions: async () => true };
  const result = await runAgent(ctx, ctx.frontMan, "Split $1,800 by income 6000/3000", null, []);
  assert.equal(model.toolResults(1)[0].result.shares[1].amount, "$600.00");
  assert.match(result.text, /1,200/);
  assert.equal(App.page.shown, null, "split_costs is a read: the page is unchanged");
  assert.equal(App.page.showSplit(args).shownOnPage, true);
  assert.equal(App.page.getState().shownOnPage.result.total, "$1,800.00");
});
