import { motion } from "@app/solid/motion";
import type { JSX } from "@solidjs/web";
import type { Component } from "solid-js";
import type { TClass } from "../lib/polymorphic.ts";
import {
	fadeUpVariants,
	MOTION_STAGGER,
	MOTION_VARIANT,
	staggerVariants,
} from "./motion-tokens.ts";

type TStaggerProps = {
	children: JSX.Element;
	class?: TClass;
	interval?: number;
};

type TStaggerItemProps = {
	children: JSX.Element;
	class?: TClass;
};

export const Stagger: Component<TStaggerProps> = (props): JSX.Element => (
	<motion.div
		class={props.class}
		variants={staggerVariants(props.interval ?? MOTION_STAGGER.BASE)}
		initial={MOTION_VARIANT.HIDDEN}
		animate={MOTION_VARIANT.VISIBLE}
	>
		{props.children}
	</motion.div>
);

export const StaggerItem: Component<TStaggerItemProps> = (
	props,
): JSX.Element => (
	<motion.div class={props.class} variants={fadeUpVariants}>
		{props.children}
	</motion.div>
);
