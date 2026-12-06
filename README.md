# Cat Merge

A single-player cat merging game in a hand-drawn notebook. Built in the existing Next.js / TypeScript project with Phaser 3 and its bundled Matter.js engine.

<img src="public/assets/ui/Screenshot 2026-10-20 233438.png" width="1000" alt="Cat Merge gameplay screenshot">

## License

The game source code is licensed under the [MIT License](LICENSE). The bundled fonts remain under the SIL Open Font License; see their license files in `public/fonts/`. The cat artwork in `public/assets/cats/` and its backups in `source-assets/` are not covered by the MIT license; obtain permission from the applicable rights holder before reusing or redistributing those files.

## Run

New to the codebase? Start with the [Cat Merge learning guide](LEARN.md).

```sh
npm install
npm run dev
```

Open http://localhost:3000. For production, run `npm run build` followed by `npm start`.

## Play

- Move the pointer or drag a finger to aim; release to drop.
- Focus the play area to use the arrow keys to aim, Space or Enter to drop, and **S** to swap.
- Two touching cats of the same tier merge. If the result merges again within 2.4 seconds, the chain multiplies the base points, up to 4×. Separate merges score independently. Tier 10 is the final tier.
- Each round starts with one swap. A two-merge chain earns another, up to two held at a time. Swapping exchanges the cat you are aiming with the next one.
- **Classic** has a random order. **Daily mix** gives everyone the same cat sequence for the UTC date, with a separate local best score for that day.
- **Rush** starts a 90-second timer on your first drop. Score as much as you can before time runs out.
- **20 drops** gives you twenty cats to build your score. After the last drop, the board has four seconds for any final merges.
- **Big cats** starts at tier 3 and deals new cats from tiers 3–6, so space fills faster.
- The next-cat card shows the cat that moves into the aiming position after your current drop.
- New cats have a 1.6-second settling grace period. The danger meter fills when a cat stays above the line and ends the round after another 1.8 seconds.
- Help and restart dialogs pause physics and round timers.
- Each mode has its own best score. Best scores, sound preferences, and discovered cat tiers are saved on the device. Choose any tier in the collection to see its name or how to unlock it.

## Project map

| File | Responsibility |
| --- | --- |
| `app/page.tsx` | Game entry page |
| `app/components/CatMerge.tsx` | Responsive UI, dialogs, accessible controls, Phaser lifecycle |
| `app/game/CatScene.ts` | Texture loading, Matter boundaries, aiming, collisions, merges, scoring, overflow, synthesized audio |
| `app/game/bridge.ts` | Typed per-instance event bridge, tier names, radii, initial state |
| `app/globals.css` | Paper grid, sketch cards, responsive layout, local fonts |
| `app/layout.tsx` | Document metadata |
| `LEARN.md` | Guided project tour and hands-on learning ideas |
| `public/assets/cats/` | Ten cat PNGs served to the game; tiers 7 and 9 are losslessly re-encoded repairs |
| `source-assets/` | Byte-for-byte backups of the truncated tier 7 and 9 PNGs |
| `public/fonts/` | Self-hosted Lilita One and Patrick Hand, with SIL font licenses |
| `tests/game.spec.js` | Browser and physics regressions |

Phaser is dynamically imported in a client effect. Physics never runs in React, and React receives only discrete state changes. Each mount owns its bridge and canvas parent; cleanup destroys the game and listeners, including under Strict Mode.

The original repository contained the Next.js starter page and cat assets but no pre-existing game engine. Phaser and the scene were added in place without recreating the project. No Ball Merge reference screenshot was supplied; the interface follows the written brief.

## Checks

```sh
npm run lint
npm run typecheck
npm run build
npx playwright install chromium
npm run test:e2e
```

The Playwright suite starts or reuses a development server on port 3000. It tests the actual Matter scene: asset decoding and transparency, singleton canvas, pointer and keyboard drops, next-preview accuracy, floor/wall collisions, merges, persistence, tier limits, overflow/restart, dialog focus/pause, and mobile touch/layout. A development-only property on the canvas mount allows controlled physics fixtures; it is omitted in production.

Screenshots are written to ignored `artifacts/`; failure traces are in ignored `test-results/`.

## Notes

- The original 1024px cat PNGs are loaded directly except tiers 7 and 9. Those two files were truncated and could render black in WebGL; their recoverable pixels were re-encoded as valid transparent PNGs at the same paths. Their original bytes are preserved in `source-assets/`.
- Audio starts after a user gesture, as required by browsers. Blocked LocalStorage does not prevent play, but prevents persistence.
- Browser automation covers Chromium and mobile viewport/touch emulation. Physical iOS and Android devices have not been tested.

## Change notes

Added Daily mix, chain scoring, swaps, a danger meter, and an interactive collection that remembers discoveries. Updated Next.js and its lint configuration to the patched 16.4.6 release after the old version blocked the local test server. By Codex (GPT-6; reasoning: not exposed).

Added Rush, 20 drops, and Big cats with separate best scores. By Codex (GPT-6; reasoning: not exposed).
