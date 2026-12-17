import type { AnimationPlaybackControlsWithThen } from "motion";
import {
	createEffect,
	onCleanup,
	onSettled,
	untrack,
	useContext,
} from "solid-js";
import {
	MotionConfigContext,
	PresenceContext,
	type TVariantScope,
	VariantContext,
} from "./motion-context.ts";
import { mergeTransitions, play, withDelay } from "./motion-play.ts";
import { exitRegister, layoutClaim, layoutRelease } from "./motion-registry.ts";
import {
	applyInstantly,
	keyframesFrom,
	resolveTarget,
	type TResolvedTarget,
} from "./motion-target.ts";
import type {
	TMotionKeyframes,
	TMotionOwnProps,
	TMotionState,
	TMotionTransition,
} from "./motion-types.ts";
import { gesturesAttach } from "./motion-gestures.ts";
import { createVariantScope } from "./variant-scope.ts";

export type TMotionHandle = {
	ref: (element: HTMLElement) => void;
	scope: TVariantScope | null;
};

export const useMotion = (props: TMotionOwnProps): TMotionHandle => {
	const config = useContext(MotionConfigContext);
	const presence = useContext(PresenceContext);
	const inherited = useContext(VariantContext);
	const index = inherited?.join() ?? 0;
	let element!: HTMLElement;
	let running: AnimationPlaybackControlsWithThen | undefined;
	let start: TMotionKeyframes | undefined;

	const initialState = (): TMotionState | false | undefined =>
		props.initial ?? (props.variants && inherited?.initial());
	const animateState = (): TMotionState | undefined =>
		props.animate ?? (props.variants && inherited?.animate());
	const target = (): TResolvedTarget | undefined =>
		resolveTarget(animateState(), props.variants);
	const transitionOf = (own?: TMotionTransition): TMotionTransition =>
		mergeTransitions(config.transition, props.transition, own);
	const skipped = untrack(
		() => presence?.skipsInitial() === true || initialState() === false,
	);

	const ref = (node: HTMLElement): void => {
		element = node;
		untrack((): void => {
			const exit = resolveTarget(props.exit, props.variants);
			start = skipped
				? target()?.values
				: resolveTarget(initialState(), props.variants)?.values;
			applyInstantly(node, start ?? {});
			props.ref?.(node);

			if (exit !== undefined) {
				const transition = transitionOf(exit.transition);
				exitRegister(node, async (): Promise<void> => {
					running?.stop();
					await play(node, exit.values, transition);
				});
			}
		});
	};

	let first = true;
	createEffect(
		() => {
			const next = target();
			return next && { ...next, transition: transitionOf(next.transition) };
		},
		(next): void => {
			const entering = first;
			first = false;
			if (next === undefined || (entering && skipped)) {
				return;
			}
			running = entering
				? play(
						element,
						keyframesFrom(start ?? {}, next.values),
						withDelay(next.transition, inherited?.delayOf(index) ?? 0),
					)
				: play(element, next.values, next.transition);
		},
	);

	onSettled(() => {
		if (props.layoutId !== undefined) {
			layoutClaim(props.layoutId, element, transitionOf());
		}
		return gesturesAttach(element, props, {
			settled: (): TMotionKeyframes => target()?.values ?? {},
			transitionOf,
		});
	});

	const layoutId = untrack(() => props.layoutId);
	const leaves = untrack(() => props.exit !== undefined);
	onCleanup((): void => {
		if (layoutId !== undefined) {
			layoutRelease(layoutId, element);
		}
		if (!leaves) {
			running?.stop();
		}
	});

	return {
		ref,
		scope: createVariantScope(
			{ initial: initialState, animate: animateState, target },
			inherited,
		),
	};
};
