import { motion } from "@app/solid/motion";
import type { JSX } from "@solidjs/web";
import type { Component } from "solid-js";
import type { TClass } from "../lib/polymorphic.ts";
import { cn } from "../lib/utils.ts";
import { MOTION_DURATION, MOTION_EASE_OUT, rowDelay } from "./motion-tokens.ts";

type TMotionTableRowProps = {
	children: JSX.Element;
	index: number;
	class?: TClass;
	tabindex?: number;
	onClick?: JSX.EventHandler<HTMLTableRowElement, MouseEvent>;
	onKeyDown?: JSX.EventHandler<HTMLTableRowElement, KeyboardEvent>;
};

export const MotionTableRow: Component<TMotionTableRowProps> = (
	props,
): JSX.Element => (
	<motion.tr
		class={cn("hover:bg-muted/50", props.class)}
		tabindex={props.tabindex}
		onClick={props.onClick}
		onKeyDown={props.onKeyDown}
		initial={{ opacity: 0, y: 6 }}
		animate={{ opacity: 1, y: 0 }}
		transition={{
			duration: MOTION_DURATION.BASE,
			ease: MOTION_EASE_OUT,
			delay: rowDelay(props.index),
		}}
	>
		{props.children}
	</motion.tr>
);
