---
title: Examples
description: Worked Para projects across host environments and use cases — frontend, backend, edge, IoT, voice, data engineering, vision.
---

Start with [a reactive score counter](/docs/quickstart/) or [a numeric WebAssembly kernel](/gunjump/). The [ROTOR MORTIS case study](/docs/rotor-mortis/) covers the cost of a real game simulation across three backends.

## By host environment

- **[Frontend](/docs/examples/frontend/)** — todo list with reactive DOM updates. Vite + vanilla DOM. Output is static.
- **[Live dashboard](/docs/examples/live-dashboard/)** — fullstack sync in SvelteKit: keyed channels, a live typed query, an optimistic `mutate`, and a polled server aggregate, through `para-kit`'s emit + SSE loop.
- **[Backend](/docs/examples/backend/)** — WebSocket server with per-connection signals and an SSE stats endpoint. Node 18+.
- **[Edge](/docs/examples/edge/)** — Durable Object rate limiter with one alert per threshold crossing. Cloudflare Workers.

## IoT and hardware

- **[Multi-plant auto waterer](/docs/examples/iot-waterer/)** — moisture sensors + pumps + tank-level sensor with `when`-block edge alerts. Real ADS1115 + Pi GPIO, plus a simulator that runs on any host.
- **[GPIO state over HTTP + SSE](/docs/examples/iot-http-state/)** — button + LED exposed as a live web surface. One `effect { }` block writes the LED AND broadcasts to every SSE client.

## Voice and ML

- **[Voice assistant](/docs/examples/voice-assistant/)** — wake-word → STT → LLM → TTS → speaker, with one grammar-constrained tool that flips a real GPIO LED. ~35 lines.
- **[Voice assistant + MCP](/docs/examples/voice-assistant-mcp/)** — same loop, bridged to a real MCP server (Context7 for live library docs, plus the official memory server for persistent recall). One `mcp.connect()` flattens every tool into the bot.
- **[Smart camera](/docs/examples/camera-motion/)** — V4L2 capture → motion detector → save a JPEG snapshot whenever motion fires. Three Parabun modules glued by an async iterator.

## Data engineering

- **[Streaming ETL](/docs/examples/streaming-etl/)** — 10M-element `|>` pipeline with SIMD primitives. Compare with `.map().reduce()` on your machine.
- **[Parquet ETL](/docs/examples/parquet-etl/)** — synthesize 50K events, write Parquet with bloom filters, demonstrate row-group skip on targeted queries. Cross-runtime.

## Setup

[Install ParaBun](/docs/install-runtime/) and check the [published packages](/docs/install-libs/) for your project. Browser and server examples include a package manifest. Hardware examples need the named devices and a compatible build. The dashboard uses the ParaKit source workspace.

## Build targets

| Project | `parabun build` target | Runner |
| --- | --- | --- |
| Frontend / browser | `--target browser` | Vite, esbuild, etc. |
| Backend / Node | `--target node` | `node dist/...` |
| Edge / Workers | `--target browser` | Wrangler |
| IoT / voice / vision | (Parabun-only) | `parabun src/...` |
| Data ETL | built-in libraries | ParaBun |

## How we test the examples

The [site repository](https://github.com/airgap/para-site) builds these pages and checks the examples on pushes and pull requests. The suite runs the quickstart, data pipelines, WebSocket servers and local Worker. Chromium exercises the frontend, playground, WebAssembly demo and case study. Device and model examples receive compile checks only. For the dashboard, we verify server extraction and compile the component with the [Para workspace preprocessor](https://github.com/airgap/para/tree/4ffb728d9d0245f2c1046529268714a7ed13cf69/packages/para-preprocess).

To run the suite on Linux, use Node 24, Bun 1.3.5, the [tested ParaBun release](/docs/install-runtime/) and a checkout of that Para revision. Run these commands from the site repository.

```sh
bun install --frozen-lockfile
node_modules/.bin/playwright install --with-deps chromium
PARA_SOURCE=/path/to/para PARABUN=/path/to/parabun bun run test
```

The public tests compare the downloaded compiler’s JavaScript and TypeScript results with Para and the browser demo. To build all six [Gunjump outputs](/gunjump/#compile-a-numeric-kernel) and compare native, WebAssembly and executable results, use Node 26, Python 3, Clang and wasm-ld. Set `GUNJUMP_ROOT` to a ParaBun workspace with dependencies installed to exercise the integrated command as well.

```sh
GUNJUMP_ROOT=/path/to/parabun-source PARABUN=/path/to/development-binary bun run test:gunjump
```
