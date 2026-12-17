import type { JSX } from "@solidjs/web";
import type { Transition } from "motion";

export type TMotionValue = string | number;
export type TMotionKeyframes = Record<
	string,
	TMotionValue | readonly TMotionValue[]
>;
export type TMotionProperty = "opacity" | "x" | "y" | "scale" | "rotate";

export type TMotionTransition = Transition;
export type TMotionTarget = Partial<
	Record<TMotionProperty, TMotionValue | readonly TMotionValue[]>
> & { transition?: TMotionTransition };
export type TMotionVariants = Record<string, TMotionTarget>;
export type TMotionState = string | TMotionTarget;

export type TMotionOwnProps = {
	initial?: false | TMotionState;
	animate?: TMotionState;
	exit?: TMotionState;
	transition?: TMotionTransition;
	variants?: TMotionVariants;
	whileHover?: TMotionTarget;
	whileTap?: TMotionTarget;
	layoutId?: string;
	ref?: (element: HTMLElement) => void;
	children?: JSX.Element;
};

export type TMotionTag = "div" | "li" | "output" | "p" | "span" | "tr";

export type TMotionProps<TTag extends TMotionTag> = Omit<
	JSX.IntrinsicElements[TTag],
	keyof TMotionOwnProps
> &
	TMotionOwnProps;
