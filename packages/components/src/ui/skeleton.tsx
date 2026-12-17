import type { ComponentProps, JSX } from "@solidjs/web";
import { type Component, omit } from "solid-js";
import { cn } from "../lib/utils.ts";

const Skeleton: Component<ComponentProps<"div">> = (props): JSX.Element => {
	const rest = omit(props, "class");

	return (
		<div
			data-slot="skeleton"
			class={cn("animate-pulse rounded-md bg-accent", props.class)}
			{...rest}
		/>
	);
};

export { Skeleton };
