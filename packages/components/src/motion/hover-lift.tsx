import { motion } from "@app/solid/motion";
import type { JSX } from "@solidjs/web";
import type { Component } from "solid-js";
import type { TClass } from "../lib/polymorphic.ts";
import { MOTION_SPRING } from "./motion-tokens.ts";

type THoverLiftProps = {
	children: JSX.Element;
	class?: TClass;
};

export const HoverLift: Component<THoverLiftProps> = (props): JSX.Element => (
	<motion.div
		class={props.class}
		whileHover={{ y: -4 }}
		whileTap={{ scale: 0.98 }}
		transition={MOTION_SPRING}
	>
		{props.children}
	</motion.div>
);
