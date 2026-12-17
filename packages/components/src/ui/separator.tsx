import type { ComponentProps, JSX } from "@solidjs/web";
import { type Component, omit } from "solid-js";
import { cn } from "../lib/utils.ts";

const SEPARATOR_ORIENTATION = {
	HORIZONTAL: "horizontal",
	VERTICAL: "vertical",
} as const;

type TSeparatorOrientation =
	(typeof SEPARATOR_ORIENTATION)[keyof typeof SEPARATOR_ORIENTATION];

type TSeparatorProps = ComponentProps<"div"> & {
	orientation?: TSeparatorOrientation;
};

const Separator: Component<TSeparatorProps> = (props): JSX.Element => {
	const rest = omit(props, "class", "orientation");
	const orientation = (): TSeparatorOrientation =>
		props.orientation ?? SEPARATOR_ORIENTATION.HORIZONTAL;

	return (
		<div
			data-slot="separator"
			role="none"
			data-orientation={orientation()}
			class={cn(
				"shrink-0 bg-border data-[orientation=horizontal]:h-px data-[orientation=horizontal]:w-full data-[orientation=vertical]:h-full data-[orientation=vertical]:w-px",
				props.class,
			)}
			{...rest}
		/>
	);
};

export { Separator };
