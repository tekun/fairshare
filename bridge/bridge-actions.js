// The actions FairShare shares with other agent sites, through its action bridge.
// The bridge loads this module in a hidden frame on FairShare's origin, which has no
// page. Only names in the manifest's "actions.agentTools" reach a partner's agents.
//
// split_costs is a pure calculator over the numbers the caller sends: it reads no page,
// no visitor record and no stored data, so it is shared with every site ("*").
import { splitCosts } from "../js/split.js";
import { SPLIT_DESCRIPTION, SPLIT_SCHEMA } from "../js/split-schema.js";

class BridgeActions {
  /** Every site on the web: the read returns only arithmetic on the caller's input. */
  static EVERY_SITE = ["*"];

  static registerActions(actions) {
    actions.register({
      name: "split_costs",
      description: SPLIT_DESCRIPTION,
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: SPLIT_SCHEMA,
      execute: (args) => splitCosts(args),
    });
  }
}

export const registerActions = BridgeActions.registerActions;
