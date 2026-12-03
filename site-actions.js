// Registers FairShare's operations with the agent runtime. Each wraps a method of the
// one page object, App.page (js/app.js), which the page's own form also calls.
import { App } from "./js/app.js";
import { SPLIT_DESCRIPTION, SPLIT_SCHEMA } from "./js/split-schema.js";

class SiteActions {
  static registerActions(actions) {
    actions.register({
      name: "get_calculator_state",
      description: "Read FairShare's split methods, page facts (what the site is and is not, the KitchenTable practice link) and the split now shown on the page. Call it before describing the page, and again in each turn that needs it.",
      effect: "read",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: () => App.page.getState(),
    });
    actions.register({
      name: "split_costs",
      description: SPLIT_DESCRIPTION,
      effect: "read",
      inputSchema: SPLIT_SCHEMA,
      execute: (args) => App.page.calculate(args),
    });
    actions.register({
      name: "show_split",
      description: "Call it only when the visitor asks to see a split on the page. Computes the split like split_costs and shows it in the page's result panel, replacing the one there. Returns the split or ok false with a reason.",
      effect: "write",
      inputSchema: SPLIT_SCHEMA,
      execute: (args) => App.page.showSplit(args),
    });
  }
}

export const registerActions = SiteActions.registerActions;
