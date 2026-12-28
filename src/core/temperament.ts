/**
 * Angeborenes Temperament. Reine Funktion.
 *
 * Jedes Mochipo bringt aus seinem Startwert eine kleine Neigung mit: je Zug einen
 * Zuschlag, dazu eine eigene Erziehung zu Beginn und eine Begabung, eine Vorliebe, die viel
 * stärker angeboren ist. So wird das nächste Ei auch beim selben Kind ein anderes Mochipo;
 * mit Pflege und Erziehung kommt man trotzdem gegen die Begabung an. Gewürfelt wird einmal,
 * beim Anlegen; das Ergebnis steht im Zustand.
 */
import { BALANCE, type Balance } from "./balance";
import { PREFERENCE_IDS } from "./forms";
import { CHANNELS, rand } from "./random";
import type { PetState, PreferenceId, TraitId } from "./types";

/**
 * Züge mit angeborenem Zuschlag: jede Vorliebe und die Nachteule. Brav und frech stecken
 * in der Erziehung zu Beginn.
 */
export const TEMPERED: readonly TraitId[] = [...PREFERENCE_IDS, "night-owl"];

/** Der Kanal, auf dem das Temperament eines Zugs würfelt. */
export const temperamentChannel = (name: string) =>
	`${CHANNELS.temperament}-${name}`;

/** Was dieses Mochipo mitbringt: Zuschlag je Zug und Erziehung zu Beginn. */
export function inbornOf(
	seed: number,
	balance: Balance = BALANCE,
): Pick<PetState, "temperament" | "discipline"> {
	const { maxTrait, maxDiscipline, disciplineStep, gift } = balance.temperament;
	const temperament: Partial<Record<TraitId, number>> = {};
	// Auf Hundertstel gerundet, damit im Spielstand glatte Zahlen stehen.
	for (const trait of TEMPERED)
		temperament[trait] =
			Math.floor(rand(seed, 0, temperamentChannel(trait)) * maxTrait * 100) /
			100;
	// Die Begabung: eine Vorliebe, viel stärker
	const born =
		PREFERENCE_IDS[
			Math.floor(
				rand(seed, 0, temperamentChannel("gift")) * PREFERENCE_IDS.length,
			)
		];
	if (born && gift.most > 0)
		temperament[born] =
			Math.round(
				(gift.least +
					rand(seed, 0, temperamentChannel("gift-size")) *
						(gift.most - gift.least)) *
					100,
			) / 100;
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

/** Die Begabung dieses Mochipos; `undefined` bei Mochipos aus der Zeit davor. */
export const giftOf = (
	state: Pick<PetState, "temperament">,
	balance: Balance = BALANCE,
): PreferenceId | undefined => {
	const { least, most } = balance.temperament.gift;
	return most > 0
		? PREFERENCE_IDS.find((id) => (state.temperament[id] ?? 0) >= least)
		: undefined;
};
