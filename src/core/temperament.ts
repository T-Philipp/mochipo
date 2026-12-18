/**
 * Angeborenes Temperament (M1.8, entschieden am 2026-12-16). Reine Funktion.
 *
 * Jedes Mochipo bringt aus seinem Startwert eine kleine Neigung mit: je Zug einen
 * Zuschlag, dazu eine eigene Erziehung zu Beginn. Das sorgt für Abwechslung – mit
 * Pflege und Erziehung bekommt man trotzdem jedes Mochipo dorthin, wo man es haben
 * möchte. Gewürfelt wird einmal, beim Anlegen; das Ergebnis steht im Zustand.
 */
import { BALANCE, type Balance } from "./balance";
import { CHANNELS, rand } from "./random";
import type { PetState, TraitId } from "./types";

/** Züge mit angeborenem Zuschlag. Brav und frech stecken in der Erziehung zu Beginn. */
export const TEMPERED: readonly TraitId[] = [
	"nimble",
	"curious",
	"waterbaby",
	"diligent",
	"cuddly",
	"gourmet",
	"night-owl",
];

/** Der Kanal, auf dem das Temperament eines Zugs würfelt. */
export const temperamentChannel = (name: string) =>
	`${CHANNELS.temperament}-${name}`;

/** Was dieses Mochipo mitbringt: Zuschlag je Zug und Erziehung zu Beginn. */
export function inbornOf(
	seed: number,
	balance: Balance = BALANCE,
): Pick<PetState, "temperament" | "discipline"> {
	const { maxTrait, maxDiscipline, disciplineStep } = balance.temperament;
	const temperament: Partial<Record<TraitId, number>> = {};
	// Auf Hundertstel gerundet, damit im Spielstand glatte Zahlen stehen.
	for (const trait of TEMPERED)
		temperament[trait] =
			Math.floor(rand(seed, 0, temperamentChannel(trait)) * maxTrait * 100) /
			100;
	// Ohne sinnvolle Schrittweite beginnt die Erziehung bei 0.
	const steps =
		disciplineStep > 0 ? Math.floor(maxDiscipline / disciplineStep) + 1 : 0;
	const discipline =
		steps > 0
			? Math.floor(rand(seed, 0, temperamentChannel("discipline")) * steps) *
				disciplineStep
			: 0;
	return { temperament, discipline };
}
