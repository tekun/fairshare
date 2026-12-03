// FairShare's calculator: split one shared family cost between people.
// Pure functions with no DOM access, used by the page, the site actions, the bridge
// (other agent sites) and the Node tests. Amounts are handled in whole cents and the
// shares always add up to the total exactly (largest-remainder rounding).

export const METHODS = Object.freeze({
  equal: "Equal shares: everyone pays the same.",
  income: "In proportion to monthly income: each pays the same percentage of what they earn.",
  weights: "Custom weights agreed by the family, such as 2:1.",
});

export const MAX_PEOPLE = 8;
export const MAX_TOTAL = 1000000;

function toCents(value) {
  return Math.round(Number(value) * 100);
}

function money(cents) {
  const sign = cents < 0 ? "-" : "";
  const abs = Math.abs(cents);
  return `${sign}$${Math.floor(abs / 100).toLocaleString("en-US")}.${String(abs % 100).padStart(2, "0")}`;
}

/**
 * Check the input without computing anything.
 *
 * :param input: {total, method, people: [{label, income?, weight?}]}.
 * :return: {ok: true} or {ok: false, reason, field}.
 */
export function checkSplit(input) {
  const total = Number(input && input.total);
  if (!Number.isFinite(total) || total <= 0 || total > MAX_TOTAL) {
    return { ok: false, reason: `The shared cost must be more than 0 and at most ${money(MAX_TOTAL * 100)}.`, field: "total" };
  }
  if (!Object.hasOwn(METHODS, input.method)) {
    return { ok: false, reason: "Method must be equal, income or weights.", field: "method" };
  }
  const people = Array.isArray(input.people) ? input.people : [];
  if (people.length < 2 || people.length > MAX_PEOPLE) {
    return { ok: false, reason: `Give between 2 and ${MAX_PEOPLE} people.`, field: "people" };
  }
  const labels = new Set();
  for (const [i, p] of people.entries()) {
    const label = String((p && p.label) || "").trim();
    if (!label) {
      return { ok: false, reason: `Person ${i + 1} needs a label, such as "Person A".`, field: "people" };
    }
    if (labels.has(label.toLowerCase())) {
      return { ok: false, reason: `Two people are both called "${label}".`, field: "people" };
    }
    labels.add(label.toLowerCase());
    if (input.method === "income") {
      const income = Number(p.income);
      if (!Number.isFinite(income) || income < 0) {
        return { ok: false, reason: `${label} needs a monthly income of 0 or more.`, field: "people" };
      }
    }
    if (input.method === "weights") {
      const weight = Number(p.weight);
      if (!Number.isFinite(weight) || weight < 0) {
        return { ok: false, reason: `${label} needs a weight of 0 or more.`, field: "people" };
      }
    }
  }
  if (input.method === "income" && people.every((p) => Number(p.income) === 0)) {
    return { ok: false, reason: "At least one person needs an income above 0 to split by income.", field: "people" };
  }
  if (input.method === "weights" && people.every((p) => Number(p.weight) === 0)) {
    return { ok: false, reason: "At least one weight must be above 0.", field: "people" };
  }
  return { ok: true };
}

/**
 * Split a cost. Shares are in cents and add up to the total exactly.
 *
 * :param input: {total, method, people: [{label, income?, weight?}]}.
 * :return: {ok: true, total, method, shares: [{label, amount, cents, percentOfCost,
 *   percentOfIncome?}], note} or the refusal from checkSplit().
 */
export function splitCosts(input) {
  const check = checkSplit(input);
  if (!check.ok) {
    return check;
  }
  const totalCents = toCents(input.total);
  const people = input.people.map((p) => ({
    label: String(p.label).trim(),
    income: p.income === undefined ? null : Number(p.income),
    weight: p.weight === undefined ? null : Number(p.weight),
  }));
  let basis;
  if (input.method === "equal") {
    basis = people.map(() => 1);
  } else if (input.method === "income") {
    basis = people.map((p) => p.income);
  } else {
    basis = people.map((p) => p.weight);
  }
  const sum = basis.reduce((a, b) => a + b, 0);
  const exact = basis.map((b) => (totalCents * b) / sum);
  const cents = exact.map(Math.floor);
  let left = totalCents - cents.reduce((a, b) => a + b, 0);
  // Largest remainder first; ties go to the earlier person, so results are stable.
  const order = exact.map((v, i) => ({ i, r: v - Math.floor(v) })).sort((a, b) => b.r - a.r || a.i - b.i);
  for (let k = 0; left > 0; k += 1, left -= 1) {
    cents[order[k % order.length].i] += 1;
  }
  const shares = people.map((p, i) => {
    const share = {
      label: p.label,
      amount: money(cents[i]),
      cents: cents[i],
      percentOfCost: Math.round((cents[i] / totalCents) * 1000) / 10,
    };
    if (input.method === "income" && p.income > 0) {
      share.percentOfIncome = Math.round((cents[i] / toCents(p.income)) * 1000) / 10;
    }
    return share;
  });
  return {
    ok: true,
    total: money(totalCents),
    totalCents,
    method: input.method,
    methodNote: METHODS[input.method],
    shares,
    note: "A starting point for a family conversation, not financial, legal or tax advice. Time and care given count too; agree what is fair together.",
  };
}
