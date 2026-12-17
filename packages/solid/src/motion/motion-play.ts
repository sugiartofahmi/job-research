import { animate, type AnimationPlaybackControlsWithThen } from "motion";
import { D } from "@mobily/ts-belt";
import { applyInstantly, onlyOpacity } from "./motion-target.ts";
import type { TMotionKeyframes, TMotionTransition } from "./motion-types.ts";

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

export const prefersReducedMotion = (): boolean =>
	globalThis.matchMedia?.(REDUCED_MOTION_QUERY).matches ?? false;

export const mergeTransitions = (
	defaults: TMotionTransition | undefined,
	own: TMotionTransition | undefined,
	target: TMotionTransition | undefined,
): TMotionTransition => {
	const type = target?.type ?? own?.type;
	return { ...(type === undefined && defaults), ...own, ...target };
};

export const withDelay = (
	transition: TMotionTransition,
	extra: number,
): TMotionTransition => ({
	...transition,
	delay: (typeof transition.delay === "number" ? transition.delay : 0) + extra,
});

export const play = (
	element: HTMLElement,
	values: TMotionKeyframes,
	transition: TMotionTransition,
): AnimationPlaybackControlsWithThen | undefined => {
	const reduced = prefersReducedMotion();
	const moving = reduced ? onlyOpacity(values) : values;

	if (reduced) {
		applyInstantly(element, values);
	}

	return D.isEmpty(moving)
		? undefined
		: animate(element, { ...moving } as Record<string, string[]>, transition);
};
