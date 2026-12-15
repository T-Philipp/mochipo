/** Zustand der Bedienleiste des Grafik-Durchstichs (M0.8). */
import { signal } from "@preact/signals";
import type { ClipName } from "./clips";
import type { Mode, Stats } from "./stage";

export const mode = signal<Mode>("layers");
export const clip = signal<ClipName>("idle");
export const stats = signal<Stats | undefined>(undefined);
export const failed = signal(false);
