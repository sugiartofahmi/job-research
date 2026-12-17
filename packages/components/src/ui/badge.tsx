import type { ComponentProps, JSX } from "@solidjs/web";
import { type Component, omit } from "solid-js";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "../lib/utils.ts";

const badgeVariants = cva(
	"inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium",
	{
		variants: {
			variant: {
				default: "bg-primary text-primary-foreground",
				outline: "border border-border text-foreground",
			},
		},
		defaultVariants: {
			variant: "default",
		},
	},
);

type TBadgeProps = ComponentProps<"span"> & VariantProps<typeof badgeVariants>;

export const Badge: Component<TBadgeProps> = (props): JSX.Element => {
	const rest = omit(props, "class", "variant");

	return (
		<span
			class={cn(badgeVariants({ variant: props.variant }), props.class)}
			{...rest}
		/>
	);
};
