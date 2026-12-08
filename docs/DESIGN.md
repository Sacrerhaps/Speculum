# Design

These notes describe where Speculum is going and what is built today. Planned parts are marked as planned.

## Premise

Everything in Speculum is an agent with a limited horizon on a timeline.

- A character knows up to moment N, from inside the world.
- A reader has read up to moment N, from outside.
- An editor sees everything and judges.
- The author stands outside time and moves freely.

It is one engine. Only the horizon and the identity text change.

The model is not a student who has read your book. It is an actor with no memory. What the character knows is the context it is given, plus the general knowledge of the model. The page limit is set by what we send, not by what the model remembers. To ask how a character can know only up to page 54, the answer is that we send only up to page 54.

## Layers

There are two layers on one engine.

The room is for craft. Characters are asked questions at a chosen moment. The horizon is closed: the answer stays true to that moment. Editors judge the text. This layer is planned for the most part, apart from the single-character conversation.

The fourth dimension is a simulation. The horizon becomes a door that the author opens on purpose. You pull a fact from another moment into the character's present, open a branch, and walk around in it.

A dial connects them instead of two modes:

- Stop 0: horizon locked, no injection.
- Stop 1: a single nudge with a rumor label. Nothing is kept.
- Stop 2: revelation or document labels, and a persistent branch.
- Stop 3: several horizons, several characters in one scene, counterfactual forks.

Today the sample app lets you inject with any label and see the reaction. Persistence of branches and stops 3 are planned.

## The ledger and the archivist

Planned. The ledger is the single place where facts live. Every view in the tool, such as the veil on the timeline, the consistency check or the dramatic irony map, is a query on it.

Three things are kept apart for every fact:

- what happened (canon),
- what the character witnessed or was told,
- what the character believes, which may be wrong.

When one character lies to another, canon and belief are both recorded. The deceived character at moment N receives the belief, not the truth. That is how being fooled stays real.

A fact has an id. Cross-references between views need it, and it cannot be added later.

The archivist is a second language model job, separate from the actor. The actor is warm, plays a role and runs during the conversation. The archivist is cold and catalogs, and runs once when you load a work. It reads the text one time and builds, for each character, who knows what, when and how. The actor never reads the work. It only receives the slice cut from the ledger. The expensive analysis happens once and the conversation only pulls a shelf.

The pipeline:

1. Split the text into scenes with an anchor that survives editing.
2. For each scene, extract the place, who is present, what happened, and for each character a knowledge delta: witnessed, told, inferred or believed.
3. Accumulate a timeline per character. Knowing at moment N means everything in the timeline up to N.

The result is a draft. The author reviews exceptions and approves, because the author knows what canon is. When the text changes, the scenes after the change are extracted again.

The sample in this repository replaces the archivist with hand-written packs.

## Story clocks

A work has three clocks. They are kept separate because they answer different questions.

Reading order is the order in which a reader meets things. It sets the reader's horizon.

Story time is when things happen in the world. It sets the character's horizon. It is an interval and sometimes a partial order, not a single number: flashbacks and montages sit in the past, and scenes cut together can share one moment. In the sample it is a number between 0 and 1, estimated by hand, and each fact carries the story time at which the character learns it. That lets a fact learned offstage, such as Hamlet reading the sealed letters at sea, enter his slice without any scene.

Writing time is when you wrote and revised each scene. It matters for draft modes and regressions after a revision. Planned.

A second pair of clocks applies to a conversation. Story time says what the character has always known. Conversation time says what passed between you in this session. The two must be labeled in the prompt, or "you just said" gets mixed with "I always knew". In god mode they are mixed on purpose.

## Packs and slices

Built. A pack is the briefing that brings a character into being:

- identity and voice, with nothing in it that depends on the moment,
- the lines already spoken, as tone examples,
- the knowledge slice for the moment,
- a never-says list and a subtext rule.

When the moment changes the pack changes. Hamlet at 1.4 and Hamlet at 1.5 are the same actor with two briefings.

The slice is cut by data, not by instruction. The compiler leaves later facts out. A prompt that says "do not mention what happens later" still sends it. This one does not send it.

Voice lines are tagged with time too. A line Hamlet speaks in act 5 would leak the future if it sat in a fixed identity text.

A character who dies keeps a frozen horizon. In the sample, Ophelia's slice stops after scene 4.5 whatever moment you pick.

Weak voice packs produce flat characters. A language model drifts toward polite, agreeable dialogue by nature. The defenses are a strong identity, quotes from the work, a never-says list, and a subtext rule. Planned additions are beat intentions from a referee, described below.

## The god's hand

Built in a first form. The author drags a fact from the dark part of the timeline to the left of the character's moment. On release a label is chosen. The fact is not shown to the character until the label is chosen.

Labels:

- revelation: undeniable, as if from above.
- document: something the character can read and check.
- rumor: said by someone else.
- premonition: a feeling, with no content.
- false memory: it feels as if it was always known.

The fact does not enter the prompt as plain truth. It enters under its own heading, framed by the label, and the character reacts with their own temper. A rumor may be doubted. A revelation may not. If the reaction is wrong for the character, the character is not firm enough, and the tool reflects this back to the author.

Built: the label framing in the prompt, and the fact is added next to the belief it contradicts, so that the character feels the conflict. Not built: saving a branch, comparing branches, and removing a known fact, which is a different mechanism because it recuts the pack and breaks the cache.

Planned on the same mechanism:

- Facing oneself: the same character at two moments in one scene, the early and the late version.
- A seer: a character at a later moment placed in an earlier scene, whom nobody believes.
- A dead character frozen at the moment of death, asked what they make of what came after.
- Counterfactual forks: change one fact at moment N, run the story forward again.

## Conflicting editors

Planned. The editor board judges the text with the same machinery as a character. Three standing seats and one rotating seat:

- structure editor, with the timeline and the ledger as evidence,
- voice editor, with a measurement of each character's voice,
- reader's advocate, with the output of a simulated reader at moment N; with no evidence the seat stays silent,
- prosecutor, who finds only faults.

Each seat sees a different slice of evidence. Two personas that see the same evidence converge to the same verdict.

Every verdict has a fixed form: a page anchor, a claim, what to cut or write, and a confidence. A negative verdict must hang on a measurement, such as a count of blind attributions. A positive verdict carries a "but". Disagreement between seats is kept and the author decides.

Two strips run side by side. The measurement strip is deterministic template sentences with numbers. No language model touches it, and each number opens the two texts it compared. The judgement strip is a model that only picks a measurement to anchor on, quotes, and proposes a cut. Anything without an anchor is marked as speculation.

An editor that always agrees is useless, and so is one that always objects. The accept and reject rate is tracked in both directions. Calibration uses corrupted copies of a scene, with a broken fact, a broken voice or a broken subtext, shown blind. The catch rate is reported.

A reverse god mode is planned: findings above a certainty threshold are put into the character's mouth and addressed to the author.

## Referee and director

Planned. For several characters in one scene, who speaks and what is said are separate layers.

The referee is cheap and fast. Each participant gives a bid between 0 and 1: was I addressed, is there a strong objection, is it my area, how long have I been silent. Rules prevent loops and starvation, give the user priority, and make silence a valid result.

The participant is the expensive part. It receives a beat intention rather than a bare "speak": "Claudius: press him, but do not show what you know". Beat intentions, tension kept unresolved, subtext and interruption are what kill flat dialogue.

The director sets the dramatic goal of a scene and overrides the referee when needed. The referee is the flow from line to line. The director is the arc of the scene.

The same loop serves an editor discussion and a character scene. Each participant has a horizon and a branch overlay. The author's hands become levers on the loop: move a horizon, inject, fork.

## Session memory

Planned. A naive version resends the whole transcript each turn. That does not scale in cost or in context. A layered version:

- the last K turns, verbatim,
- a summary of older turns,
- a state shelf for structural things that change in conversation, such as belief, mood and commitments, so they survive summarizing.

In a branch the state shelf returns to the truth of the branch and is saved with it. A branch is a saved overlay on the canon: the base moment, the injected facts with sources, the evolved beliefs, the summary. Switching branches loads another overlay.

## The golden rule

Canon is read-only. Session and branch events are never written back to canon, or the experiment contaminates what it measures. There is one exception: the author may carry a finding into the work on purpose, as a rewrite by hand. Nothing leaks in on its own.

Speculum does not write prose for the work.

## Leak defense

Three rings, one document.

1. Structural. The compiler leaves later facts out. This is built.
2. Labeled door. Later facts enter only as labeled stimuli. This is built for injection.
3. Detector. A cheap check compares a reply with the facts after the moment, minus the injected ones. Because the structural ring works, the detector looks for uncanny hits, where a character reasons to the future by their own logic, and asks the author whether the foreshadowing is too obvious. Planned.

The author's own messages are a real leak path: an author who knows page 90 writes a question that gives it away. A pre-check that offers to turn it into a labeled injection is planned.

## Interface

The spine is a horizontal timeline with a "now" cursor for the character's moment. Everything up to it is lit and means "knows". Everything beyond it is behind a veil. Pins on the dark side are facts that can be pulled back. A pulled pin draws a branch off the spine.

The tesseract view places each scene as a point. The x axis is reading order. The w axis is story time. A fourth-dimensional rotation in the xw plane lets you slide from one reading to the other, and scenes that share a story moment collapse to one point. The projection goes four dimensions to three to two. Branches are the fifth dimension in this picture: different possible lines from the same start. Changing a founding fact is a sixth step. This ladder is a metaphor for the interface and has nothing to do with the eleven dimensions of string theory.

The rotation, projection and placement math is in `src/four` and is tested. It is small on purpose. A general four-dimensional library is a separate project.

Room tone is brown noise with a 55 Hz hum. It cuts for 700 ms at an injection and comes back slowly. There is no music.

## Voice

Characters speak aloud with the system voice, on the device. No third-party speech service is involved. Listening to the user and interruption are planned.

## Ink

Planned. A smart pen on dotted paper streams live handwriting over Bluetooth to the app. The idea is that ink is the author and typeface is the machines. Handwriting would carry the god's hand gesture and the carrying of a finding into canon. A panel for this existed as a prototype and is not part of this repository.

## Instruments

Planned. A hollow-character test, an information ablation test, a heartbeat chart of tension, a prophet test, twin scenes, and a fixed exam of thirty cases to run after every prompt change. A fair-play meter for mysteries asks whether a reader who stopped at scene N could name the culprit, and whether the clues are too many or unfair.

## What is built

| Part | State |
|---|---|
| Shell: Electron, TypeScript, React, Vite, encrypted key | built |
| Timeline with veil, tesseract with scenes, gaze slider, room, room tone | built |
| God's hand gesture with five labels, injection into the prompt | built |
| Branches | on screen only, not saved |
| Engine: streaming, caching, typed errors, refusals, spend log | built |
| Knowledge slice by story time, frozen horizon | built, packs written by hand |
| Character voice | system voice on macOS |
| Listening to the user, interruption | not built |
| Ledger and archivist | not built |
| Leak detector | not built |
| Referee and director | not built |
| Editor board, prosecutor, measurement strip | not built |
| Session memory | not built |
| Fair-play engine | not built |
| Instruments and exam | not built |
| Holodeck, counterfactual forks, witness entities | not built |
| Import of Fountain and Final Draft | not built |
| Pen ink | not in this repository |

## Limits

- Single user, local, no server. Another author runs it on their own machine with their own file and key.
- The work leaves the machine in slices, sent to the API provider. Check the provider's data terms for unpublished work.
- Cost grows with conversation length and with the number of participants. Prompt caching and cheaper models for referee and detector jobs are the planned answer.
- A turn that takes more than ten seconds breaks the room. Streaming and parallel checks are planned for that.
- Refusals happen on dark material. The engine reports them and does not hide them.
- The archivist will be wrong sometimes. Review by exception and a blind check against a few scenes the author answers by hand are planned.
- A model update changes how a character speaks. Packs should be versioned and branches stamped with a model id. Planned.
