/** Zustand der Bedienleiste der Werkbank (M0.8, M0.6). */
import { signal } from "@preact/signals";
import type { Timbre } from "./audio";
import type { CharacterName } from "./character";
import type { FormName } from "./figure";
import type { MoodName } from "./moods";
import type { Stage, Stats } from "./stage";

/** Gewählte Stimmung; `undefined` nach dem Würfeln. */
export const mood = signal<MoodName | undefined>("content");
export const character = signal<CharacterName>("calm");
export const form = signal<FormName>("adult");
export const stats = signal<Stats | undefined>(undefined);
export const failed = signal(false);

/**
 * Die laufende Bühne. Es gibt immer nur eine; `ready` zählt hoch, wenn eine neue fertig ist.
 * `onPet`: Was beim Antippen (Streicheln) zusätzlich geschieht; `false` heißt abgelehnt,
 * dann zeigt die Bühne keine Freude.
 */
export const live: {
	stage: Stage | undefined;
	onPet: (() => boolean) | undefined;
} = { stage: undefined, onPet: undefined };
export const ready = signal(0);

/** Werkbank mit Reglern oder Entwurf des Hauptbildschirms. */
export const mode = signal<"bench" | "game">("bench");
/** Die Figur ausblenden, solange Mochipo ein Ei ist (es gibt noch keine Ei-Figur). */
export const figureHidden = signal(false);
/** In der Werkbank gewählte Form und Charakter; der Spiel-Entwurf stellt sie beim Verlassen wieder her. */
export const benchForm = signal<FormName>("adult");
export const benchCharacter = signal<CharacterName>("calm");
export const muted = signal(false);

/** Hintergründe der Werkbank: Dateien unter `public/durchstich/hintergruende/`. */
export const SCENES = ["room", "meadow", "night"] as const;
export type SceneName = (typeof SCENES)[number];
export const scene = signal<SceneName>("room");
/** In der Werkbank gewählte Szene; der Spiel-Entwurf stellt sie beim Verlassen wieder her. */
export const benchScene = signal<SceneName>("room");
/** Bedienleiste ein- oder ausgeblendet, um die Szene frei zu sehen. */
export const panel = signal(true);

/** Gruppen der Bedienleiste; es ist immer nur eine sichtbar. */
export const TABS = ["mood", "look", "sound"] as const;
export const tab = signal<(typeof TABS)[number]>("mood");

export const timbre = signal<Timbre>("pure");
/** Tonlagen zum Vergleich: Faktor auf die berechnete Tonhöhe. */
export const PITCHES = { low: 0.8, mid: 1, high: 1.2 } as const;
export const pitch = signal<keyof typeof PITCHES>("mid");
