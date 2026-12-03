// The split action's schema and description, shared by the page's actions and the
// bridge, so FairShare's own assistant and partner sites see the same tool.
import { MAX_PEOPLE, MAX_TOTAL } from "./split.js";

export const SPLIT_DESCRIPTION = "Split one shared monthly or one-off family cost between 2 to 8 people with FairShare's calculator: equal, by income (each pays the same share of income) or by agreed weights. Returns each person's amount (adds up exactly), percent of the cost and, by income, percent of their income. Changes nothing. Use labels such as Person A, never names.";

export const SPLIT_SCHEMA = Object.freeze({
  type: "object",
  additionalProperties: false,
  required: ["total", "method", "people"],
  properties: {
    total: { type: "number", minimum: 0.01, maximum: MAX_TOTAL, description: "The shared cost in dollars, from the visitor." },
    method: { type: "string", enum: ["equal", "income", "weights"], description: "How to split it." },
    people: {
      type: "array",
      minItems: 2,
      maxItems: MAX_PEOPLE,
      description: "Each person sharing the cost.",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["label"],
        properties: {
          label: { type: "string", minLength: 1, maxLength: 40, description: "A label such as Person A, never a real name." },
          income: { type: "number", minimum: 0, maximum: 10000000, description: "Monthly income in dollars, for method income." },
          weight: { type: "number", minimum: 0, maximum: 100, description: "Agreed weight, for method weights." },
        },
      },
    },
  },
});
