// FairShare page UI: the calculator form and result panel. The form calls the same
// App.page.showSplit the assistant's website_show_split tool calls.
import { App } from "./app.js";

const page = App.page;
const $ = (sel) => document.querySelector(sel);
let count = 0;

function method() {
  return document.querySelector('input[name="method"]:checked').value;
}

function addPerson(label, value) {
  count += 1;
  const row = document.createElement("div");
  row.className = "person";
  const id = `p${count}`;
  row.innerHTML = `<div><label for="${id}-label">Label</label><input type="text" id="${id}-label" class="p-label" maxlength="40"></div>
    <div><label for="${id}-value" class="p-value-label">Monthly income ($)</label><input type="number" id="${id}-value" class="p-value" min="0" step="0.01"></div>
    <button type="button" class="x" aria-label="Remove this person">✕</button>`;
  row.querySelector(".p-label").value = label;
  row.querySelector(".p-value").value = value;
  row.querySelector(".x").addEventListener("click", () => { row.remove(); });
  $("#people").append(row);
  syncLabels();
}

function syncLabels() {
  const m = method();
  document.querySelectorAll(".person").forEach((row) => {
    const value = row.querySelector(".p-value");
    row.querySelector(".p-value-label").textContent = m === "income" ? "Monthly income ($)" : m === "weights" ? "Weight" : "(not used)";
    value.disabled = m === "equal";
  });
}

function readForm() {
  const m = method();
  const people = [...document.querySelectorAll(".person")].map((row) => {
    const p = { label: row.querySelector(".p-label").value.trim() };
    const v = row.querySelector(".p-value").value;
    if (m === "income") p.income = v === "" ? NaN : Number(v);
    if (m === "weights") p.weight = v === "" ? NaN : Number(v);
    return p;
  });
  return { total: Number($("#total").value), method: m, people };
}

function render() {
  const shown = page.shown;
  const body = $("#result-body");
  if (!shown) return;
  const r = shown.result;
  const max = Math.max(...r.shares.map((s) => s.cents));
  const rows = r.shares.map((s) => `<tr><td>${escape(s.label)}</td><td class="num">${s.amount}</td><td class="num">${s.percentOfCost}%</td>${r.method === "income" ? `<td class="num">${s.percentOfIncome ?? "–"}%</td>` : ""}<td style="width:30%"><div class="bar" style="width:${Math.round((s.cents / max) * 100)}%"></div></td></tr>`).join("");
  body.innerHTML = `<p><strong>${r.total}</strong> · ${escape(r.methodNote)}</p>
    <table><thead><tr><th>Who</th><th class="num">Pays</th><th class="num">Of cost</th>${r.method === "income" ? '<th class="num">Of income</th>' : ""}<th><span class="sr-only">Share</span></th></tr></thead><tbody>${rows}</tbody></table>
    <p class="small">${escape(r.note)}</p>`;
}

function escape(text) {
  return String(text).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

$("#split-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const result = page.showSplit(readForm());
  $("#split-error").textContent = result.ok ? "" : result.reason;
});
$("#add-person").addEventListener("click", () => addPerson(`Person ${String.fromCharCode(64 + document.querySelectorAll(".person").length + 1)}`, ""));
document.querySelectorAll('input[name="method"]').forEach((r) => r.addEventListener("change", syncLabels));
addPerson("Person A", "6000");
addPerson("Person B", "3000");
page.subscribe(render);
