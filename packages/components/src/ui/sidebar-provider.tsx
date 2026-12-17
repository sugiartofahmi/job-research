import type { ComponentProps, JSX } from "@solidjs/web";
import { type Component, omit } from "solid-js";
import { cn } from "../lib/utils.ts";
import {
	SIDEBAR_WIDTH,
	SIDEBAR_WIDTH_ICON,
	SidebarContext,
} from "./sidebar-context.ts";
import {
	type TSidebarStateOptions,
	useSidebarState,
} from "./use-sidebar-state.ts";

type TSidebarProviderProps = Omit<ComponentProps<"div">, "style"> &
	TSidebarStateOptions & {
		style?: JSX.CSSProperties;
	};

export const SidebarProvider: Component<TSidebarProviderProps> = (
	props,
): JSX.Element => {
	const rest = omit(
		props,
		"class",
		"style",
		"defaultOpen",
		"open",
		"onOpenChange",
	);
	const sidebar = useSidebarState(() => props);

	return (
		<SidebarContext value={sidebar}>
			<div
				data-slot="sidebar-wrapper"
				style={{
					"--sidebar-width": SIDEBAR_WIDTH,
					"--sidebar-width-icon": SIDEBAR_WIDTH_ICON,
					...props.style,
				}}
				class={cn(
					"group/sidebar-wrapper flex min-h-svh w-full has-data-[variant=inset]:bg-sidebar",
					props.class,
				)}
				{...rest}
			/>
		</SidebarContext>
	);
};
