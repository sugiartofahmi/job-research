import { motion } from "@app/solid/motion";
import type { JSX } from "@solidjs/web";
import type { Component } from "solid-js";
import type { TClass } from "../lib/polymorphic.ts";
import { fadeUpVariants, MOTION_VARIANT } from "./motion-tokens.ts";

type TFadeInProps = {
	children: JSX.Element;
	class?: TClass;
	delay?: number;
};

export const FadeIn: Component<TFadeInProps> = (props): JSX.Element => (
	<motion.div
		class={props.class}
		variants={fadeUpVariants}
		initial={MOTION_VARIANT.HIDDEN}
		animate={MOTION_VARIANT.VISIBLE}
		transition={{ delay: props.delay ?? 0 }}
	>
		{props.children}
	</motion.div>
);
