---
title: Architecture
description: Choose between a JavaScript bundle, ParaBun built-ins and an experimental Gunjump kernel.
---

ParaBun parses Para syntax in `.pts` and `.pjs` files. The target determines which dependencies a bundle can use. Start with the [same program on ParaBun and Node](/docs/quickstart/).

## What's in the box

- **`@lyku/para-*`** names a package. Check [package availability](/docs/install-libs/) before adding a dependency. Some packages require a source workspace.
- **`para:*`** names a built-in library in ParaBun. For example, `para:simd` is available without a separate npm install.
- **`parabun:*`** names a runtime module. The module can be present even when the host lacks the necessary hardware, drivers or model files.

A check in the package column indicates source availability. Use the linked references to check individual operations and platform limits.

| Module | `@lyku/para-*` | Built-in | What it does |
|---|:---:|:---:|---|
| schema | ✓ | — | The spine's type side — brand types, `Infer`, `FromDecl` ([docs](/docs/schema/)) |
| signals | ✓ | `para:signals` | Reactive state — Signal / Computed / Effect |
| sync | ✓ | — | Server-authoritative replicas — parse-gated, sequence-reconciled ([docs](/docs/sync/)) |
| kit | ✓ | — | Fullstack sync projection — emit + host + SSE bridge ([docs](/docs/kit/)) |
| parallel | ✓ | `para:parallel` | Worker pool — pmap / preduce / psort + Mutex / Semaphore |
| arena | ✓ | `para:arena` | Buffer pool + JSC-GC-deferring `scope()` |
| lifecycle | ✓ | `para:lifecycle` | Process-state coordination — `keepAlive` with SIGINT/SIGTERM + onShutdown hook |
| simd | ✓ | `para:simd` | SIMD over typed arrays — sum, dot, matVec, topK |
| csv | ✓ | `para:csv` | RFC 4180 parse / stringify |
| arrow | ✓ | `para:arrow` | In-memory Arrow + IPC + Parquet |
| rtp | ✓ | `para:rtp` | RFC 3550 RTP packets + jitter buffer |
| mcp | ✓ | `para:mcp` | Model Context Protocol client (stdio + WebSocket) |
| image | — | ✓ | JPEG / PNG / WebP / AVIF / HEIC / JPEG-XL — decode, encode, filters |
| video | — | `parabun:video` | [Video API and implementation status](/docs/video/) |
| audio | — | ✓ | WAV / MP3 / FLAC / AAC / OGG / Opus + ALSA capture / playback |
| llm | — | ✓ | [Models and inference backends](/docs/llm/) |
| vision | — | ✓ | Frame analysis — motion, YOLO, OCR, ONNX runtime |
| speech | — | ✓ | Voice activity detection + Whisper STT + Piper TTS |
| assistant | — | ✓ | Turn-taking voice agent over speech + llm |
| gpu | — | ✓ | CUDA + Metal compute — matVec, conv2D, scan, reduce, histogram |
| gpio | — | ✓ | Linux GPIO — digital in/out, edge events |
| i2c | — | ✓ | Linux I²C with SMBus convenience |
| spi | — | ✓ | Linux SPI with multi-segment transfers |
| camera | — | ✓ | V4L2 frame capture |

How to read it at a glance:

- **Both columns filled** → portable library that gets faster on Parabun.
- **— in `@lyku/para-*`** → Parabun-only. System codecs, GPU, and kernel drivers don't have a credible browser/Node equivalent.
- **— in `parabun:*`** → pure JS is already as fast as native here, so we don't ship one.
- **`planned`** → on the roadmap. The `@lyku/para-*` library works today; the native fast path is tracked but not yet shipped.

More npm packages back Para language and tooling features:

| Package | Backs which feature |
|---|---|
| `@lyku/para-pipeline` | `\|>` operator runtime + affine-chain `compile()` |
| `@lyku/para-decimal` | Exact-decimal arithmetic for `0.1d` literals ([docs](/docs/decimal/)) |
| `@lyku/para-extract` | The `ts<import('./x').T>` checker-driven schema extractor ([docs](/docs/schema/#the-ts-extractor--tsimportxt)) |
| `@lyku/para-preprocess` | The `.pui` component preprocessor ([docs](/docs/pui/)) |
| `@lyku/para-check` | `pui-check` — batch type-checking for `.pui` ([docs](/docs/pui/#type-checking--pui-check)) |
| `@lyku/para-ui-native` | Native-reactive `.pui` adapters — parabun capability modules as `source` cells (pre-release) |

## What you can build

For a [browser app](/docs/examples/frontend/), bundle with `--target browser` and serve the emitted JavaScript. For a [Node service](/docs/examples/backend/), build with `--target node` and install external dependencies on the host. A [Worker](/docs/examples/edge/) can run a browser-targeted bundle using supported web APIs.

Keep code that opens a camera or uses a specific accelerator on a supported ParaBun host. For an isolated numerical loop, [Gunjump](/gunjump/) offers a different boundary. The host supplies scalars and buffers to a compiled function. [ROTOR MORTIS](/docs/rotor-mortis/) uses a game-specific adapter to pass simulation state to Godot.

## Next steps

- [Install the libraries](/docs/install-libs/) and check which packages are published.
- [Install ParaBun](/docs/install-runtime/) for the native modules.
- [Examples](/docs/examples/) — runnable code across frontend / backend / edge.
- Module deep-dives: [`@lyku/para-signals`](/docs/signals/), [`@lyku/para-csv`](/docs/csv/), [`parabun:llm`](/docs/llm/), [`parabun:gpu`](/docs/gpu/), and the [full list in the sidebar](/docs/).
