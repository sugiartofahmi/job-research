import { PanelLeft } from "@lucide/solid";
import type { ComponentProps, JSX } from "@solidjs/web";
import { type Component, omit } from "solid-js";
import { UI_MESSAGE } from "../lib/messages.ts";
import { cn } from "../lib/utils.ts";
import { Button } from "./button.tsx";
import { useSidebar } from "./sidebar-context.ts";

type TSidebarTriggerProps = Omit<
	ComponentProps<typeof Button<"button">>,
	"onClick"
> & {
	onClick?: () => void;
};

export const SidebarTrigger: Component<TSidebarTriggerProps> = (
	props,
): JSX.Element => {
	const rest = omit(props, "class", "onClick");
	const sidebar = useSidebar();

	return (
		<Button
			data-sidebar="trigger"
			data-slot="sidebar-trigger"
			variant="ghost"
			size="icon"
			class={cn("size-7", props.class)}
			onClick={(): void => {
				props.onClick?.();
				sidebar.toggleSidebar();
			}}
			{...rest}
		>
			<PanelLeft />
			<span class="sr-only">{UI_MESSAGE.SIDEBAR_TOGGLE}</span>
		</Button>
	);
};

export const SidebarRail: Component<ComponentProps<"button">> = (
	props,
): JSX.Element => {
	const rest = omit(props, "class");
	const sidebar = useSidebar();

	return (
		<button
			type="button"
			data-sidebar="rail"
			data-slot="sidebar-rail"
			aria-label={UI_MESSAGE.SIDEBAR_TOGGLE}
			tabindex={-1}
			onClick={(): void => sidebar.toggleSidebar()}
			title={UI_MESSAGE.SIDEBAR_TOGGLE}
			class={cn(
				"absolute inset-y-0 z-20 hidden w-4 -translate-x-1/2 transition-all ease-linear group-data-[side=left]:-right-4 group-data-[side=right]:left-0 after:absolute after:inset-y-0 after:left-1/2 after:w-[2px] hover:after:bg-sidebar-border sm:flex",
				"in-data-[side=left]:cursor-w-resize in-data-[side=right]:cursor-e-resize",
				"[[data-side=left][data-state=collapsed]_&]:cursor-e-resize [[data-side=right][data-state=collapsed]_&]:cursor-w-resize",
				"group-data-[collapsible=offcanvas]:translate-x-0 group-data-[collapsible=offcanvas]:after:left-full hover:group-data-[collapsible=offcanvas]:bg-sidebar",
				"[[data-side=left][data-collapsible=offcanvas]_&]:-right-2",
				"[[data-side=right][data-collapsible=offcanvas]_&]:-left-2",
				props.class,
			)}
			{...rest}
		/>
	);
};

export const SidebarInset: Component<ComponentProps<"main">> = (
	props,
): JSX.Element => {
	const rest = omit(props, "class");

	return (
		<main
			data-slot="sidebar-inset"
			class={cn(
				"relative flex w-full flex-1 flex-col bg-background",
				"md:peer-data-[variant=inset]:m-2 md:peer-data-[variant=inset]:ml-0 md:peer-data-[variant=inset]:rounded-xl md:peer-data-[variant=inset]:shadow-sm md:peer-data-[variant=inset]:peer-data-[state=collapsed]:ml-2",
				props.class,
			)}
			{...rest}
		/>
	);
};
