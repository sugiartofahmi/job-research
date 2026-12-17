import { animate } from "motion";
import { type Accessor, createEffect, createSignal, untrack } from "solid-js";
import { prefersReducedMotion } from "./motion-play.ts";
import type { TMotionTransition } from "./motion-types.ts";

const START = 0;
const INSTANT: TMotionTransition = { duration: 0 };

export const useAnimatedNumber = (
	value: Accessor<number>,
	transition: TMotionTransition,
): Accessor<number> => {
	const [shown, setShown] = createSignal(START);

	createEffect(value, (target): (() => void) => {
		const controls = animate(untrack(shown), target, {
			...(prefersReducedMotion() ? INSTANT : transition),
			onUpdate: (latest: number): void => {
				setShown(latest);
			},
		});

		return (): void => controls.stop();
	});

	return shown;
};
