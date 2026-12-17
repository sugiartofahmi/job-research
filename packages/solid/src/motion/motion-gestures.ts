import { hover, press } from "motion";
import { play } from "./motion-play.ts";
import { resolveTarget, restValues } from "./motion-target.ts";
import type {
	TMotionKeyframes,
	TMotionOwnProps,
	TMotionTarget,
	TMotionTransition,
} from "./motion-types.ts";

type TGestureContext = {
	settled: () => TMotionKeyframes;
	transitionOf: (own?: TMotionTransition) => TMotionTransition;
};

const gesturePlay = (
	element: HTMLElement,
	active: TMotionTarget,
	context: TGestureContext,
): (() => void) => {
	const resolved = resolveTarget(active, undefined);
	const values = resolved?.values ?? {};
	const transition = context.transitionOf(resolved?.transition);

	play(element, values, transition);
	return (): void => {
		play(element, restValues(values, context.settled()), transition);
	};
};

export const gesturesAttach = (
	element: HTMLElement,
	props: Pick<TMotionOwnProps, "whileHover" | "whileTap">,
	context: TGestureContext,
): (() => void) => {
	const { whileHover, whileTap } = props;
	const stopHover =
		whileHover &&
		hover(element, () => gesturePlay(element, whileHover, context));
	const stopPress =
		whileTap && press(element, () => gesturePlay(element, whileTap, context));

	return (): void => {
		stopHover?.();
		stopPress?.();
	};
};
