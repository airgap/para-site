---
title: Para docs
description: Start with a reactive program, choose where to run it, and try the Gunjump compiler preview.
---

[Write your first program](/docs/quickstart/) to see how a score updates when its inputs change. You can also [explore syntax in the playground](/playground/) without installing a compiler.

## Choose a starting point

| Goal | Start here |
| --- | --- |
| Learn the syntax in `.pts` and `.pjs` files | [Language reference](/docs/language/) |
| Run a script or build a bundle | [Install ParaBun](/docs/install-runtime/) |
| Use the libraries in an existing JavaScript app | [Packages and dependencies](/docs/install-libs/) |
| Create a reactive interface | [Components with .pui](/docs/pui/) |
| Use the camera, GPU or audio devices | [ParaBun modules](/runtime/#stack) |
| Compile a numeric function to native code or WebAssembly | [Gunjump preview](/gunjump/) |

## From source to a running application

ParaBun understands Para syntax and runs JavaScript. You can deploy a JavaScript bundle to a different host if it supports the bundle’s dependencies. The [architecture guide](/docs/architecture/) explains what to check.

The [worked examples](/docs/examples/) cover browsers, a WebSocket server, Workers and hardware. For a measured comparison of three simulation backends, see [ROTOR MORTIS at 120 Hz](/docs/rotor-mortis/).

The [draft specification](/spec/) describes language design and proposed behavior. Use the guides above to check what runs today.
