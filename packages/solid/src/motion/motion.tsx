import { Dynamic, type JSX } from "@solidjs/web";
import { type Component, omit } from "solid-js";
import { VariantContext } from "./motion-context.ts";
import type { TMotionProps, TMotionTag } from "./motion-types.ts";
import { useMotion } from "./use-motion.ts";

const createMotion =
	<TTag extends TMotionTag>(tag: TTag): Component<TMotionProps<TTag>> =>
	(props): JSX.Element => {
		const handle = useMotion(props);
		const rest = omit(
			props,
			"initial",
			"animate",
			"exit",
			"transition",
			"variants",
			"whileHover",
			"whileTap",
			"layoutId",
			"ref",
			"children",
		);

		return (
			<Dynamic component={tag as string} {...rest} ref={handle.ref}>
				<VariantContext value={handle.scope}>{props.children}</VariantContext>
			</Dynamic>
		);
	};

export const motion = {
	div: createMotion("div"),
	li: createMotion("li"),
	output: createMotion("output"),
	p: createMotion("p"),
	span: createMotion("span"),
	tr: createMotion("tr"),
} as const;
