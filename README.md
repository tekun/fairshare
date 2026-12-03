# FairShare — split a shared family cost fairly

FairShare is a small **open agentic website** (Worldwide Agentic Web MVP Profile 0.3): a
calculator that splits a shared family cost equally, in proportion to income, or by
weights, with largest-remainder rounding so the shares always add up to the cent.

**Live:** https://tekun.github.io/fairshare/ · network URL
`https://tekun.github.io/fairshare/fairshare_splitter`

- One agent, `fair_share_calculator`, runs in the visitor's browser on the visitor's own
  AI key (BYOK). Site actions: `get_calculator_state`, `split_costs` (read), `show_split`
  (write).
- Its bridge (`bridge/action-bridge.html`) shares only the pure read `split_costs` with
  other agent sites (`"*"`). Other sites that call this network run it in their own
  visitor's browser and get only that read.
- It is the peer site of **KitchenTable** (https://tekun.github.io/kitchentable/,
  source https://github.com/tekun/kitchentable), which calls it for the "parent's care
  costs" practice scenario.

Files: `fairshare_splitter.hocon` → `fairshare_splitter.network.json` (built),
`agent-manifest.json`, `links.json`, `agent-mcp.json` and `.well-known/` (built),
`site-actions.js`, `site.js`, `js/`, `bridge/`, `runtime/` (agentify-website runtime,
Apache-2.0), `tests/` (`node --test "tests/*.test.mjs"`).

The assistant sends the visitor's messages, and the page data it reads, to the LLM
provider the visitor picks. The network file, including instructions, is public.

License: Apache-2.0.
