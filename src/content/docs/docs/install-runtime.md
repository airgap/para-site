---
title: Install ParaBun
description: Install a released binary, check its revision and run a Para program.
---

The [release checked with these examples](https://github.com/airgap/parabun/releases/tag/parabun-c1547de7ef) includes Linux x64 and macOS arm64 builds. For the latest release, download and review the [installer](https://github.com/airgap/parabun/blob/main/install.sh), then run it.

```bash
curl -fsSL https://raw.githubusercontent.com/airgap/parabun/main/install.sh -o install.sh
bash install.sh
```

The install script downloads a prebuilt binary (`parabun`) and the matching VS Code / Cursor / Kiro extension, drops them under `~/.parabun/`, and adds the binary to your shell `$PATH`.

Open a new terminal and check the installed revision.

```bash
parabun --revision
parabun -e 'console.log("hello")'
```

Try [your first Para program](/docs/quickstart/). The [standalone Gunjump compiler](/gunjump/) uses this binary when you build Para files.

## Editor extension

The VS Code-family extension (works for `code`, `cursor`, and `kiro`) provides:

- TextMate grammar for `.pts` / `.ptsx` / `.pjs` / `.pjsx` files.
- An LSP with hover, go-to-definition, semantic highlighting, purity diagnostics, memo arity hints, and operator documentation.
- Full chat-template detection on `.gguf` paths in `parabun:llm` calls.

Install it independently of the runtime:

```bash
curl -fsSL https://raw.githubusercontent.com/airgap/parabun/main/install-extension.sh | bash
```

The script picks up whichever IDE binaries are on `$PATH` and installs the extension into all of them.

## Updating

Check the [release list](https://github.com/airgap/parabun/releases) for a newer binary. The installer downloads the latest release by default. Record `parabun --revision` before and after updating to identify the compiler used by a build.

## Uninstall

```bash
rm -rf ~/.parabun
# remove the PATH export from your shell rc
```

The extension is uninstalled through the IDE's own extension manager.

## Build from source

```bash
git clone https://github.com/airgap/parabun
cd parabun
bun install
bun bd                 # debug build at ./build/debug/bun-debug
bun run build:release  # release build at ./build/release/bun
```

`bun bd` accepts trailing arguments and passes them to the built binary, which is the recommended way to run your local build (`bun bd test foo.test.ts`, `bun bd -e 'console.log("hi")'`). See [`CLAUDE.md`](https://github.com/airgap/parabun/blob/main/CLAUDE.md) in the repo for the full build flag reference.

## Platform support

| Platform | Prebuilt binary in `parabun-c1547de7ef` |
| --- | --- |
| Linux x86-64 | `parabun-linux-x64` |
| macOS arm64 | `parabun-macos-arm64` |
| Linux arm64, macOS x86-64, Windows | No asset in this release |

A binary for a platform does not guarantee that a specific device or acceleration backend is available. See the [module index](/runtime/#stack).
