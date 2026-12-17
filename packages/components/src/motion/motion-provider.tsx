import { MotionConfig } from "@app/solid/motion";
import type { JSX } from "@solidjs/web";
import type { Component } from "solid-js";
import { MOTION_TRANSITION } from "./motion-tokens.ts";

type TMotionProviderProps = {
	children: JSX.Element;
};

export const MotionProvider: Component<TMotionProviderProps> = (
	props,
): JSX.Element => (
	<MotionConfig transition={MOTION_TRANSITION}>{props.children}</MotionConfig>
);
