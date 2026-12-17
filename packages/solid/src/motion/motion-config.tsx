import type { JSX } from "@solidjs/web";
import type { Component } from "solid-js";
import { MotionConfigContext } from "./motion-context.ts";
import type { TMotionTransition } from "./motion-types.ts";

type TMotionConfigProps = {
	children: JSX.Element;
	transition?: TMotionTransition;
};

export const MotionConfig: Component<TMotionConfigProps> = (
	props,
): JSX.Element => (
	<MotionConfigContext value={{ transition: props.transition }}>
		{props.children}
	</MotionConfigContext>
);
