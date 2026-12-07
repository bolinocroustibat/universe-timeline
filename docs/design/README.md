# Design

The design explorations for the timeline, kept in the repo so the decisions and
mock-ups stay with the code: the art-direction canvas.

## Design canvas

- **Live canvas** (private, owner access): https://claude.ai/artifact/WS4Jh5XfV8iRTSTZo7u5Ur
- **Snapshot**: [`canvas/`](canvas/), copied from the live canvas on 2026-12-07.

### Format

Each `*.dc.html` file is one artboard in the "Design Component" format of the canvas
editor: HTML markup with `{{…}}` placeholders, filled by the small `Component` class
at the bottom of the file. `canvas.json` lists the artboards, their position on the
canvas, the section titles and notes.

The files load `./support.js`, the editor runtime, which is not part of this snapshot.
Opened directly in a browser, they show unfilled placeholders: read them as source,
or open the live canvas to see them rendered.

### What's in it

The artboards, in canvas order:

| Section | Artboards | Outcome |
|---|---|---|
| 5 art directions | Observatoire, **Atlas**, Strates, Signal, Nuit cosmique | **Atlas** (encyclopedia plate) chosen |
| Atlas follow-ups | Atlas — night mode, Atlas — events with uncertainty | Night theme, point / range / interval rules |
| Event labels | Cards with a talon, Flags on masts, Oblique captions | **Cards with a talon** chosen |
| Talon iterations | Column talons, Dense pile, Through-the-pile talons, Folding piles | Column talon; deck stacking |
| Colour | Inks, **Lavis** | **Lavis** (ink-washed cards, 6 inks) chosen |
| Overlaps and depth | Overlapping ranges, Card depth | Cross-hatched margins, **soft shadow** chosen |
| Talon uncertainty | Fading hatches, Engraver's stipple, **Bell curve** | **Bell curve** chosen |
| Bell shape | **Rounded**, Tent | **Rounded** chosen |
| Fixed start or end | Plateau and slopes, Ink posts, Dense core | Fixed bounds drawn as vertical walls (`EventCard.svelte`) |
| Receded events | Today, **Faded ink**, Line proof, Tracing veil | **Faded ink** chosen |
| Zoom slider | Map scale, **Engraved wedge and lens**, Atlas tabs | **Engraved wedge and lens** chosen |

Several artboards are interactive in the live canvas (marked "cliquable"): hover, click
to bring a card to the front, toggles between variants.
