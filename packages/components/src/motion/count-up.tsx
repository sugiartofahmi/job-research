import { useAnimatedNumber } from "@app/solid/motion";
import type { JSX } from "@solidjs/web";
import type { Component } from "solid-js";
import type { TClass } from "../lib/polymorphic.ts";
import { MOTION_DURATION, MOTION_EASE_OUT } from "./motion-tokens.ts";

type TCountUpProps = {
	value: number;
	class?: TClass;
};

export const CountUp: Component<TCountUpProps> = (props): JSX.Element => {
	const count = useAnimatedNumber(() => props.value, {
		duration: MOTION_DURATION.COUNT,
		ease: MOTION_EASE_OUT,
	});

	return <span class={props.class}>{Math.round(count())}</span>;
};
