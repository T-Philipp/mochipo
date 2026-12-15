/** Zustand der Bedienleiste der Werkbank (M0.8, M0.6). */
import { signal } from "@preact/signals";
import type { CharacterName } from "./character";
import type { FormName } from "./figure";
import type { MoodName } from "./moods";
import type { Stats } from "./stage";

/** Gewählte Stimmung; `undefined` nach dem Würfeln. */
export const mood = signal<MoodName | undefined>("content");
export const character = signal<CharacterName>("calm");
export const form = signal<FormName>("erwachsen");
export const stats = signal<Stats | undefined>(undefined);
export const failed = signal(false);
export const muted = signal(false);
