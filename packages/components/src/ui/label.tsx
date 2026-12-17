import type { ComponentProps, JSX } from "@solidjs/web";
import { type Component, omit } from "solid-js";
import { cn } from "../lib/utils.ts";

const Label: Component<ComponentProps<"label">> = (props): JSX.Element => {
	const rest = omit(props, "class", "for", "children");

	return (
		<label
			for={props.for}
			data-slot="label"
			class={cn(
				"flex cursor-pointer items-center gap-2 text-sm leading-none font-medium select-none group-data-[disabled=true]:pointer-events-none group-data-[disabled=true]:opacity-50 peer-disabled:cursor-not-allowed peer-disabled:opacity-50 peer-data-disabled:cursor-not-allowed peer-data-disabled:opacity-50",
				props.class,
			)}
			{...rest}
		>
			{props.children}
		</label>
	);
};

export { Label };
