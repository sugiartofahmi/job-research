import { usePopperContext } from "@kobalte/core/popper";
import { S } from "@mobily/ts-belt";
import type { Accessor } from "solid-js";

const PLACEMENT_SEPARATOR = "-";

export const usePopperSide = (): Accessor<string | undefined> => {
	const popper = usePopperContext();

	return (): string | undefined =>
		S.split(popper.currentPlacement(), PLACEMENT_SEPARATOR)[0];
};
