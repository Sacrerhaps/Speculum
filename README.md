[![ci](https://github.com/Sacrerhaps/Speculum/actions/workflows/ci.yml/badge.svg)](https://github.com/Sacrerhaps/Speculum/actions/workflows/ci.yml)

# Speculum

Speculum is a desktop writers' room for screenwriters and novelists. You talk to a character of your work at a chosen moment in story time. The character knows only what happened up to that moment, and answers in their own voice.

The bundled work is Hamlet by William Shakespeare (public domain), with packs for Hamlet and Ophelia. All of it is sample data. It stands in for your own screenplay or novel.

![Speculum with the Hamlet sample: timeline, tesseract view and the room panel](docs/images/main-screen.png)

## Why

A language model has no memory of your script. What a character "knows" is whatever you put in the prompt. If the prompt holds a summary of the whole script, the character at page 12 knows what happens on page 90, and the conversation is useless for checking page 12.

Speculum puts the limit in the data. Every fact carries the story time at which the character learns it. Only facts with a time at or before the chosen moment enter the prompt. The model cannot leak a fact it was never sent. Move the moment and the same character speaks differently: Hamlet before the ghost speaks in scene 1.5 has no murder to avenge, and after it he does.

The second part is a way to break that limit on purpose. You can pull a later fact back to an earlier moment and label how it arrives: revelation, document, rumor, premonition or false memory. Then you watch how the character reacts. If the reaction feels wrong, the character is not written firmly enough.

The design is in [docs/DESIGN.md](docs/DESIGN.md).

## Run

Node 22 or later and npm.

```
npm install
npm run dev
```

The app opens without a key. The timeline, the tesseract view, the character switch and the god's hand all work, with hand-written sample replies. To talk to a character, click "add API key" in the top right and paste your own Anthropic API key. The key is encrypted with the system storage (Electron safeStorage) and kept in the app data folder. It is never written into the project.

Other commands:

```
npm test            unit tests, the SDK is mocked, no network
npm run typecheck
npm run build
npm run browser     the same interface in a plain browser, without the engine
npm run selftest    builds and starts Electron once, prints versions
```

Voice output uses the macOS `say` command with the English voice Daniel. Set `SPECULUM_VOICE` to use another voice. On other systems the voice button does nothing.

## How it works

A character pack holds an identity text, a list of lines the character has spoken, and a list of facts. Each fact has a story time, a scene, a mode (witnessed, told, inferred, believed) and optionally an end time after which the character stops believing it.

When you ask a question, the main process builds two system blocks. The first is the identity, which does not change. The second is the knowledge slice for the chosen moment: the facts known so far, the lines spoken so far, and any injected facts under their own heading with their label. Both blocks are marked for prompt caching. The reply streams back chunk by chunk.

The engine uses the official Anthropic SDK. It handles typed errors, a refusal stop reason, a server-side fallback with a retry for endpoints that reject the field, and it appends one line per call to a spend log in the app data folder. Prices are constants in `src/shared/cost.ts`.

The tesseract view places each scene as a point with x as reading order and w as story time, then rotates the shape in the xw plane. The four-dimensional math is in `src/four`.

```
src/main        Electron main process and the engine
src/preload     the bridge between shell and interface
src/shared      types, knowledge slicing, cost
src/four        four-dimensional rotation, projection, scene placement
src/sample      the Hamlet sample: scenes, packs, pins, openers
src/renderer    React interface
tests           vitest
```

To use your own work, replace the files in `src/sample`. The shape of the data is in `src/shared/story.ts`.

## What exists and what is planned

Exists:

- The shell, the encrypted key store, the streaming engine with caching, errors, refusals and the spend log.
- Knowledge slicing by story time, the frozen horizon of a character who dies, and injection of later facts with five labels.
- The timeline with a veil, the tesseract view, the room panel, the room tone.
- Two sample packs written by hand.

Planned, not built: the ledger and the archivist that reads a script and builds the packs, a detector for leaks, several characters in one scene, the editor board, saved branches, session memory, import of Fountain and Final Draft files, and listening to the user's voice. See the design document for each.

## Limits

- The packs are written by hand. Nothing reads a script for you yet.
- A branch exists only on screen. It is lost when you close it.
- Story times in the sample are an estimate.
- The model can ignore the slice. The slice keeps later facts out of the prompt, but it cannot force the model to stay in character.
- The slice and the conversation are sent to the API provider. Do not use the app with text you are not allowed to send there.
- Desktop only, one user, your own key. There is no server.
