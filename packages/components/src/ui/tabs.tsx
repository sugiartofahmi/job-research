import { Tabs as TabsPrimitive } from "@kobalte/core/tabs";
import type { ComponentProps, JSX } from "@solidjs/web";
import { type Component, omit } from "solid-js";
import { cn } from "../lib/utils.ts";

export const Tabs: Component<ComponentProps<typeof TabsPrimitive<"div">>> = (
	props,
): JSX.Element => {
	const rest = omit(props, "class");

	return (
		<TabsPrimitive
			data-slot="tabs"
			class={cn("flex flex-col gap-6", props.class)}
			{...rest}
		/>
	);
};

export const TabsList: Component<
	ComponentProps<typeof TabsPrimitive.List<"div">>
> = (props): JSX.Element => {
	const rest = omit(props, "class");

	return (
		<TabsPrimitive.List
			data-slot="tabs-list"
			class={cn(
				"inline-flex w-fit items-center gap-1 rounded-lg bg-muted p-1 text-muted-foreground",
				props.class,
			)}
			{...rest}
		/>
	);
};

export const TabsTrigger: Component<
	ComponentProps<typeof TabsPrimitive.Trigger<"button">>
> = (props): JSX.Element => {
	const rest = omit(props, "class");

	return (
		<TabsPrimitive.Trigger
			data-slot="tabs-trigger"
			class={cn(
				"relative inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium whitespace-nowrap transition-colors outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 data-selected:text-foreground [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
				props.class,
			)}
			{...rest}
		/>
	);
};

export const TabsContent: Component<
	ComponentProps<typeof TabsPrimitive.Content<"div">>
> = (props): JSX.Element => {
	const rest = omit(props, "class");

	return (
		<TabsPrimitive.Content
			data-slot="tabs-content"
			class={cn("outline-none", props.class)}
			{...rest}
		/>
	);
};
