"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { catNames, catPath, dropLimit, GameBridge, gameModes, initialState, maxSwaps, type GameMode } from "../game/bridge";

function Doodle({
  kind,
  className = "",
}: {
  kind: "star" | "cat" | "paw";
  className?: string;
}) {
  return (
    <svg
      className={className}
      viewBox="0 0 64 64"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.3"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {kind === "star" ? (
        <path d="m32 5 7 19 20 2-16 13 5 20-17-11-17 10 5-20L4 25l21-2Z" />
      ) : kind === "cat" ? (
        <>
          <path d="M13 27 12 8l17 12h9L53 8l-2 23c9 25-44 31-42 5Z" />
          <path d="M21 33v3m20-3v3m-12 3 3 3 3-3m-3 3v4m-14-5L3 38m15 8L4 48m42-7 15-4m-15 9 15 3" />
        </>
      ) : (
        <>
          <path d="M20 38c6-14 17-14 23-1 12 14 1 20-10 16-14 5-24-3-13-15Z" />
          <ellipse
            cx="13"
            cy="28"
            rx="5"
            ry="7"
            transform="rotate(-25 13 28)"
          />
          <ellipse cx="25" cy="17" rx="5" ry="7" />
          <ellipse cx="40" cy="18" rx="5" ry="7" />
          <ellipse cx="51" cy="29" rx="5" ry="7" transform="rotate(25 51 29)" />
        </>
      )}
    </svg>
  );
}

function SoundIcon({ muted }: { muted: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4 9h4l5-5v16l-5-5H4Z" />
      {muted ? (
        <path d="m17 9 5 6m0-6-5 6" />
      ) : (
        <>
          <path d="M17 8c3 2 3 6 0 8m3-11c5 4 5 10 0 14" />
        </>
      )}
    </svg>
  );
}

export default function CatMerge() {
  const host = useRef<HTMLDivElement>(null);
  const bridgeRef = useRef<GameBridge | null>(null);
  const [state, setState] = useState(initialState);
  const [help, setHelp] = useState(false);
  const [restartMode, setRestartMode] = useState<GameMode | null>(null);
  const [selectedTier, setSelectedTier] = useState<number | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const bridge = new GameBridge();
    bridgeRef.current = bridge;
    const unsubscribe = bridge.on("state", setState);
    let disposed = false;
    let game: import("phaser").Game | undefined;
    let resizeObserver: ResizeObserver | undefined;
    // A separate mount node prevents a deferred Strict Mode destroy removing a new canvas.
    const mount = document.createElement("div");
    host.current?.appendChild(mount);
    void Promise.all([import("phaser"), import("../game/CatScene")])
      .then(([Phaser, { default: CatScene }]) => {
        if (disposed) return;
        const initialWidth = Math.max(1, host.current?.clientWidth ?? 480);
        const initialHeight = Math.max(1, host.current?.clientHeight ?? 600);
        game = new Phaser.Game({
          type: Phaser.AUTO,
          parent: mount,
          width: initialWidth,
          height: initialHeight,
          transparent: true,
          physics: {
            default: "matter",
            matter: { gravity: { x: 0, y: 1.15 }, enableSleeping: false },
          },
          scale: {
            mode: Phaser.Scale.RESIZE,
            autoCenter: Phaser.Scale.CENTER_BOTH,
          },
          render: { antialias: true, pixelArt: false },
          scene: new CatScene(bridge),
          audio: { noAudio: true },
        });
        resizeObserver = new ResizeObserver(() => {
          const width = host.current?.clientWidth ?? 0;
          const height = host.current?.clientHeight ?? 0;
          if (width > 0 && height > 0 && game) game.scale.resize(width, height);
        });
        if (host.current) resizeObserver.observe(host.current);
        // Development-only inspection for physics regression tests; no production global.
        if (process.env.NODE_ENV === "development")
          Object.defineProperty(mount, "__phaserGame", { value: game });
      })
      .catch(() => {
        if (!disposed)
          setState((previous) => ({ ...previous, status: "error" }));
      });
    return () => {
      disposed = true;
      resizeObserver?.disconnect();
      unsubscribe();
      bridgeRef.current = null;
      game?.destroy(true);
      mount.remove();
    };
  }, []);

  const modal = help || restartMode !== null || state.status === "over";
  useEffect(() => {
    bridgeRef.current?.emit("pause", modal);
    if (!modal) return;
    const previous = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    return () => previous?.focus();
  }, [modal]);

  const finalDrop = state.mode === "limited" && state.drops >= dropLimit;
  const canSwap = state.status === "playing" && !finalDrop && state.swaps > 0 && state.current !== state.next;
  const changingMode = restartMode !== null && restartMode !== state.mode;
  const selected = selectedTier ?? state.discovered;
  const seconds = state.secondsLeft;
  const dropsLeft = Math.max(0, dropLimit - state.drops);
  const modeStatus = state.mode === "rush"
    ? `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`
    : state.mode === "limited"
      ? finalDrop && state.status === "playing" ? "Final drop settling…" : `${dropsLeft} ${dropsLeft === 1 ? "drop" : "drops"} left`
      : state.mode === "big" ? "Drops from tiers 3–6" : "";
  const roundTitle = state.roundEnd === "time"
    ? "Time’s up!"
    : state.roundEnd === "drops" ? "All 20 drops used!" : "Full of fluff!";

  function restart(mode = restartMode ?? state.mode) {
    bridgeRef.current?.emit("restart", mode);
    setRestartMode(null);
  }

  function chooseMode(mode: GameMode) {
    if (mode === state.mode) return;
    if (state.drops) setRestartMode(mode);
    else restart(mode);
  }

  return (
    <main className="notebook" data-mode={state.mode}>
      <header className="title-block">
        <span className="title-star">
          <Doodle kind="star" />
        </span>
        <h1>
          CAT <span>MERGE</span>
          <i aria-hidden="true">!</i>
        </h1>
        <div className="mode-picker" aria-label="Game mode" role="group">
          {(Object.keys(gameModes) as GameMode[]).map(mode => (
            <button key={mode} type="button" title={gameModes[mode].rule} aria-pressed={state.mode === mode}
              onClick={() => chooseMode(mode)} disabled={state.status !== "playing"}>
              {gameModes[mode].label}
            </button>
          ))}
        </div>
        <Doodle kind="paw" className="title-paw" />
      </header>

      <section className="game-layout" aria-label="Cat Merge game">
        <aside className="score-rail">
          <div className="paper-card score-card">
            <span className="card-label">SCORE</span>
            <strong aria-live="polite" aria-atomic="true" data-testid="score">
              {state.score.toLocaleString()}
            </strong>
            <span className="score-scribble" aria-hidden="true" />
          </div>
          <div className="paper-card best-card">
            <span className="card-label">
              <span aria-hidden="true">♛</span> BEST
            </span>
            <strong data-testid="best">{state.best.toLocaleString()}</strong>
            <span className="little-note">
              {state.mode === "daily" ? "today’s best" : state.mode === "classic" ? "your personal best" : `${gameModes[state.mode].label} best`}
            </span>
          </div>
          <div className="round-card" aria-label="Round statistics">
            <span>Merges <b>{state.merges}</b></span>
            <span>Best chain <b>{state.bestChain || "—"}</b></span>
            {state.mode === "daily" && <time dateTime={state.dailyDate}>{state.dailyDate}</time>}
          </div>
        </aside>

        <div className="board-column">
          <div className="board" data-status={state.status} data-danger={state.pressure > 0}>
            <div
              ref={host}
              className="phaser-host"
              tabIndex={0}
              role="group"
              aria-label="Cat drop area. Move the pointer or drag to aim, release to drop. Keyboard: left and right arrows to aim, Space or Enter to drop, S to swap."
              onKeyDown={(event) => {
                if (modal) return;
                if (event.key.toLowerCase() === "s" && canSwap && !event.repeat) {
                  event.preventDefault();
                  bridgeRef.current?.emit("swap", undefined);
                  return;
                }
                if (
                  ["ArrowLeft", "ArrowRight", " ", "Enter"].includes(event.key)
                ) {
                  event.preventDefault();
                  if (event.key.startsWith("Arrow"))
                    bridgeRef.current?.emit(
                      "aim",
                      event.key === "ArrowLeft" ? -18 : 18,
                    );
                  else if (!event.repeat)
                    bridgeRef.current?.emit("drop", undefined);
                }
              }}
            />
            {state.status === "playing" && state.drops === 0 ? (
              <div className="empty-hint" aria-hidden="true">
                <Doodle kind="cat" />
                <span>It starts with one little cat.</span>
                <small>Tap anywhere to drop</small>
              </div>
            ) : null}
            <span className="limit-note">
              {state.pressure > 0 ? "Pile too high!" : "Danger line"}
            </span>
            {state.status === "loading" ? (
              <div className="board-message" role="status">
                <Doodle kind="paw" />
                <p>Rounding up the cats…</p>
              </div>
            ) : null}
            {state.status === "error" ? (
              <div className="board-message" role="alert">
                <p>The cats couldn’t load.</p>
                <button onClick={() => window.location.reload()}>
                  Try again
                </button>
              </div>
            ) : null}
          </div>
          <div className="board-controls">
            <button className="swap-button" type="button" onClick={() => bridgeRef.current?.emit("swap", undefined)} disabled={!canSwap}
              aria-keyshortcuts="S" aria-label={`Swap current and next cat. ${state.swaps} of ${maxSwaps} swaps available`}>
              <span aria-hidden="true">⇄</span> Swap <b>{state.swaps}</b>
            </button>
            <div className="round-strip">
              {modeStatus && (
                <span className="mode-status" role={state.mode === "rush" ? "timer" : undefined}
                  aria-label={state.mode === "rush" ? "Time left" : undefined} data-testid="mode-status">
                  {modeStatus}
                </span>
              )}
              {state.pressure > 0 && (
                <progress className="danger-meter" value={state.pressure} max={100} aria-label="Time above the danger line" />
              )}
              {!modeStatus && state.pressure === 0 && (
                <span>{state.bestChain > 1 ? `${state.bestChain}× best chain` : "Chain merges earn swaps"}</span>
              )}
            </div>
            <button
              type="button"
              className="sound-button"
              onClick={() => bridgeRef.current?.emit("sound", undefined)}
              aria-label={state.muted ? "Enable sound" : "Mute sound"}
              aria-pressed={!state.muted}
              disabled={state.status === "loading" || state.status === "error"}
            >
              <SoundIcon muted={state.muted} />
            </button>
          </div>
        </div>

        <aside className="next-rail">
          <div className="paper-card next-card">
            <span className="card-label">NEXT CAT</span>
            <div className="next-image">
              <Image
                src={catPath(state.next)}
                alt={`Next cat, tier ${state.next}`}
                width={100}
                height={100}
                unoptimized
                priority
              />
            </div>
            <span className="little-note">{catNames[state.next - 1]}</span>
          </div>
        </aside>
      </section>

      <section className="progress-section" aria-label="Cat merge progression">
        <div className="progress-title">
          <span>THE CAT COLLECTION</span>
          <span>{state.discovered} / {catNames.length} discovered</span>
        </div>
        <ol className="collection">
          {catNames.map((name, index) => (
            <li
              key={name}
              className={index + 1 <= state.discovered ? "discovered" : "locked"}
            >
              <button type="button" onClick={() => setSelectedTier(index + 1)} aria-pressed={index + 1 === selected}
                aria-label={index + 1 <= state.discovered ? `Tier ${index + 1}, ${name}` : `Tier ${index + 1}, locked`}>
                <Image src={catPath(index + 1)} alt="" width={49} height={49} unoptimized />
                <span>{index + 1}</span>
              </button>
            </li>
          ))}
        </ol>
        <p className="collection-description" role="status">
          {selected <= state.discovered
            ? `${catNames[selected - 1]} · Tier ${selected}`
            : `Tier ${selected} · Merge two tier ${selected - 1} cats to discover it.`}
        </p>
      </section>

      <footer>
        <button
          onClick={() => setHelp(true)}
          disabled={state.status === "loading" || state.status === "error"}
        >
          <span className="help-icon" aria-hidden="true">
            ?
          </span>{" "}
          How to play
        </button>
        <button
          onClick={() => (state.drops ? setRestartMode(state.mode) : restart())}
          disabled={state.status === "loading" || state.status === "error"}
        >
          <span aria-hidden="true">↻</span> Start fresh
        </button>
      </footer>

      {modal ? (
        <div
          className="modal-backdrop"
          onKeyDown={(event) => {
            if (event.key === "Escape" && state.status !== "over") {
              setHelp(false);
              setRestartMode(null);
            }
            if (event.key === "Tab") {
              const buttons =
                dialogRef.current?.querySelectorAll<HTMLButtonElement>(
                  "button",
                );
              if (!buttons?.length) return;
              const first = buttons[0],
                last = buttons[buttons.length - 1];
              if (event.shiftKey && document.activeElement === first) {
                event.preventDefault();
                last.focus();
              } else if (!event.shiftKey && document.activeElement === last) {
                event.preventDefault();
                first.focus();
              }
            }
          }}
        >
          <section
            className="modal paper-card"
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-title"
          >
            <Doodle kind={state.status === "over" ? "cat" : "paw"} />
            <h2 id="modal-title">
              {help
                ? "A little guide to merging"
                : state.status === "over"
                  ? roundTitle
                  : changingMode ? "Switch game mode?" : "A fresh page?"}
            </h2>
            {help ? (
              <>
                <p>
                  Move your mouse or drag a finger to aim. Release to drop your
                  cat.
                </p>
                <p>
                  Two matching cats merge. If the new cat merges again quickly,
                  you score a chain bonus. The first two-merge chain earns a swap.
                </p>
                <p className="little-note">
                  Press ← or → to aim, Space to drop, and S to swap the next cat.
                  <br />
                  {gameModes[state.mode].rule}
                </p>
                <button
                  ref={closeRef}
                  className="primary-button"
                  onClick={() => setHelp(false)}
                >
                  Let&apos;s play
                </button>
              </>
            ) : (
              <>
                <p>
                  {state.status === "over"
                    ? `${state.score.toLocaleString()} points · ${state.merges} merges · best chain ${state.bestChain}`
                    : changingMode
                      ? "Switching modes starts a new round. Your scores and cat collection are saved."
                      : "Clear the board and start again? Your best score and collection are saved."}
                </p>
                <button
                  ref={closeRef}
                  className="primary-button"
                  onClick={() => restart()}
                >
                  {state.status === "over" ? "One more round" : changingMode ? "Switch mode" : "Start fresh"}
                </button>
                {state.status !== "over" ? (
                  <button
                    className="cancel-button"
                    onClick={() => setRestartMode(null)}
                  >
                    Keep playing
                  </button>
                ) : null}
              </>
            )}
          </section>
        </div>
      ) : null}
    </main>
  );
}
