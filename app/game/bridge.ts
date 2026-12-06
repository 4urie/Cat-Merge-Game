export const maxSwaps = 2;
export const rushSeconds = 90;
export const dropLimit = 20;
export const gameModes = {
  classic: { label: "Classic", rule: "Keep merging until the pile overflows." },
  daily: { label: "Daily mix", rule: "Play the same cat sequence as everyone else. It changes each UTC day." },
  rush: { label: "Rush", rule: `Score as much as you can in ${rushSeconds} seconds. The first drop starts the clock.` },
  limited: { label: "20 drops", rule: `Make each of your ${dropLimit} drops count. The final drop has a few seconds to finish merging.` },
  big: { label: "Big cats", rule: "Start with tier 3. New drops are tiers 3–6, so the board fills faster." },
};
export type GameMode = keyof typeof gameModes;
export type RoundEnd = "overflow" | "time" | "drops";

export type GameState = {
  score: number;
  best: number;
  current: number;
  next: number;
  highest: number;
  discovered: number;
  drops: number;
  merges: number;
  bestChain: number;
  swaps: number;
  pressure: number;
  mode: GameMode;
  dailyDate: string;
  secondsLeft: number;
  roundEnd: RoundEnd | null;
  muted: boolean;
  status: "loading" | "playing" | "over" | "error";
};

export const initialState: GameState = {
  score: 0,
  best: 0,
  current: 1,
  next: 1,
  highest: 1,
  discovered: 1,
  drops: 0,
  merges: 0,
  bestChain: 0,
  swaps: 1,
  pressure: 0,
  mode: "classic",
  dailyDate: "",
  secondsLeft: 0,
  roundEnd: null,
  muted: false,
  status: "loading",
};

type Events = {
  state: GameState;
  restart: GameMode;
  swap: undefined;
  sound: undefined;
  aim: number;
  drop: undefined;
  pause: boolean;
};

/** One bridge per mounted game. No frame-by-frame React updates. */
export class GameBridge {
  private listeners = new Map<keyof Events, Set<(value: never) => void>>();

  on<K extends keyof Events>(event: K, callback: (value: Events[K]) => void) {
    const listeners = this.listeners.get(event) ?? new Set();
    listeners.add(callback as (value: never) => void);
    this.listeners.set(event, listeners);
    return () => {
      listeners.delete(callback as (value: never) => void);
    };
  }

  emit<K extends keyof Events>(event: K, value: Events[K]) {
    this.listeners.get(event)?.forEach((listener) => listener(value as never));
  }
}

export const catPath = (tier: number) => `/assets/cats/${tier}-3d-ball.png`;
export const catNames = [
  "Pepper",
  "Mochi",
  "Biscuit",
  "Peaches",
  "Clover",
  "Pudding",
  "Cloud",
  "Lavender",
  "Marshmallow",
  "Your Meowjesty",
];
export const radii = [25, 31, 38, 46, 55, 65, 76, 88, 101, 116];
