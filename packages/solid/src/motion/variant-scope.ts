import { type Accessor, untrack } from "solid-js";
import { match, P } from "ts-pattern";
import type { TVariantScope } from "./motion-context.ts";
import type { TResolvedTarget } from "./motion-target.ts";
import type { TMotionState } from "./motion-types.ts";

type TVariantSource = {
	initial: Accessor<TMotionState | false | undefined>;
	animate: Accessor<TMotionState | undefined>;
	target: Accessor<TResolvedTarget | undefined>;
};

const labelOf = (state: TMotionState | undefined): string | undefined =>
	typeof state === "string" ? state : undefined;

export const createVariantScope = (
	source: TVariantSource,
	inherited: TVariantScope | null,
): TVariantScope | null => {
	let members = 0;

	if (labelOf(untrack(source.animate)) === undefined) {
		return inherited;
	}

	return {
		initial: (): string | false | undefined => {
			const state = source.initial();
			return state === false ? false : labelOf(state);
		},
		animate: (): string | undefined => labelOf(source.animate()),
		join: (): number => {
			members += 1;
			return members - 1;
		},
		delayOf: (index): number =>
			match(source.target()?.transition?.delayChildren)
				.with(P.number, (delay) => delay)
				.with(P.instanceOf(Function), (delay) => delay(index, members))
				.otherwise(() => 0),
	};
};
