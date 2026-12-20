import { fmt, t } from "../../i18n";
import { isTrick } from "./tricks";

/** Die gelernten Kunststücke als Zeile, auf der Erinnerungskarte und im Album; unbekannte Namen fallen heraus. */
export function TrickLine(props: { tricks: readonly string[] | undefined }) {
	const known = (props.tricks ?? []).filter(isTrick);
	if (known.length === 0) return null;
	return (
		<p>
			{t("home.farewell.tricks", {
				list: fmt.list(known.map((trick) => t(`trick.${trick}`))),
			})}
		</p>
	);
}
