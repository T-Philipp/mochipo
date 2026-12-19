/** Zustand der Bedienleiste der Werkbank (M0.8, M0.6). */
import { signal } from "@preact/signals";
import type { Timbre } from "../scene/audio";
import type { CharacterName } from "../scene/character";
import type { BackdropName } from "../scene/layout";
import { type Look, plainLook } from "../scene/looks";
import type { MoodName } from "../scene/moods";
import type { Stage, Stats } from "../scene/stage";

/** Gewählte Stimmung; `undefined` nach dem Würfeln. */
export const mood = signal<MoodName | undefined>("content");
export const character = signal<CharacterName>("calm");
/** Gewicht zum Ansehen (M2.18), −1 bis 1 wie `setHeft`. */
export const heft = signal(0);
/** Vorliebe zum Ansehen (M3.16): eine voll, keine, oder ein alter Senior. */
export const quirk = signal<string>("none");
/** Decke des Urlaubs-Modus zum Ansehen (M3.20). */
export const blanket = signal(false);
/** Andenken zum Ansehen (M3.18): je Klick eins mehr, höchstens vier. */
export const keepsakes = signal<readonly string[]>([]);
/** Figur und Färbung auf der Bühne; `undefined` zeigt keine (Ei). */
export const look = signal<Look | undefined>(plainLook("adult-balanced"));
export const stats = signal<Stats | undefined>(undefined);
export const failed = signal(false);

/** Die laufende Bühne. Es gibt nur eine, für alle Figuren. */
export const live: { stage: Stage | undefined } = { stage: undefined };

export const muted = signal(false);

/** Gezeigter Hintergrund (`BACKDROPS` in `src/scene/layout.ts`). */
export const scene = signal<BackdropName>("room");
/** Bedienleiste ein- oder ausgeblendet, um die Szene frei zu sehen. */
export const panel = signal(true);

/** Gruppen der Bedienleiste; es ist immer nur eine sichtbar. */
export const TABS = ["mood", "look", "sound"] as const;
export const tab = signal<(typeof TABS)[number]>("mood");

export const timbre = signal<Timbre>("pure");
/** Tonlagen zum Vergleich: Faktor auf die berechnete Tonhöhe. */
export const PITCHES = { low: 0.8, mid: 1, high: 1.2 } as const;
export const pitch = signal<keyof typeof PITCHES>("mid");
