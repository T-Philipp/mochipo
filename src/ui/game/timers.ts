/**
 * Zeitgeber, die sich aufräumen: Was später geschehen soll, darf nicht mehr geschehen, wenn
 * der Auftraggeber fort ist (ein Feld verlässt die Seite, die Regie endet).
 */
import { useEffect, useRef } from "preact/hooks";

export interface Timers {
	/** Führt `action` nach `milliseconds` aus; gibt eine Kennung für `cancel` zurück. */
	later(action: () => void, milliseconds: number): number;
	cancel(id: number | undefined): void;
	/** Verwirft alles, was noch aussteht. */
	clear(): void;
}

export function createTimers(): Timers {
	const pending = new Set<number>();
	return {
		later(action, milliseconds) {
			const id = window.setTimeout(() => {
				pending.delete(id);
				action();
			}, milliseconds);
			pending.add(id);
			return id;
		},
		cancel(id) {
			if (id === undefined) return;
			window.clearTimeout(id);
			pending.delete(id);
		},
		clear() {
			for (const id of pending) window.clearTimeout(id);
			pending.clear();
		},
	};
}

/** Zeitgeber einer Komponente: Was beim Verlassen noch aussteht, verfällt. */
export function useTimers(): Timers {
	const timers = useRef<Timers>(undefined);
	timers.current ??= createTimers();
	const created = timers.current;
	useEffect(() => () => created.clear(), []);
	return created;
}
