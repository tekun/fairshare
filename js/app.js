// FairShare's page object: the calculator's current result and its operations. The
// page's own form and the website_* tools call the same methods. No DOM access here.
import { METHODS, splitCosts } from "./split.js";

export const SITE_FACTS = Object.freeze({
  purpose: "FairShare splits one shared family cost, such as a parent's care, rent or a family trip, between 2 to 8 people: equally, by income, or by agreed weights.",
  notThis: "A calculator only. It is not financial, legal or tax advice, keeps no records and contacts no one.",
  practiceLink: "https://tekun.github.io/kitchentable/",
  practiceNote: "To rehearse the conversation about the split, use KitchenTable.",
});

export class SplitPage {
  constructor() {
    this.version = 0;
    this.shown = null; // the split shown on the page
    this.listeners = new Set();
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  changed() {
    this.version += 1;
    for (const fn of this.listeners) {
      try { fn(this); } catch (error) { console.error("FairShare render failed", error); }
    }
  }

  /** What the agents read: methods, page facts and the split shown on the page. */
  getState() {
    return {
      ok: true,
      version: this.version,
      site: { ...SITE_FACTS },
      methods: { ...METHODS },
      shownOnPage: this.shown ? JSON.parse(JSON.stringify(this.shown)) : null,
    };
  }

  /** Compute a split without changing the page. */
  calculate(input) {
    return splitCosts(input);
  }

  /** Compute a split and show it in the page's result panel. */
  showSplit(input) {
    const result = splitCosts(input);
    if (!result.ok) {
      return result;
    }
    this.shown = { input: JSON.parse(JSON.stringify(input)), result };
    this.changed();
    return { ...result, shownOnPage: true, version: this.version };
  }
}

export class App {
  static page = new SplitPage();
}
