import { Polymorphic } from "@kobalte/core/polymorphic";
import type { ComponentProps, JSX, ValidComponent } from "@solidjs/web";
import { type Component, omit } from "solid-js";
import type { TPolymorphicProps } from "../lib/polymorphic.ts";
import { cn } from "../lib/utils.ts";

export const SidebarMenu: Component<ComponentProps<"ul">> = (
	props,
): JSX.Element => {
	const rest = omit(props, "class");

	return (
		<ul
			data-slot="sidebar-menu"
			data-sidebar="menu"
			class={cn("flex w-full min-w-0 flex-col gap-1", props.class)}
			{...rest}
		/>
	);
};

export const SidebarMenuItem: Component<ComponentProps<"li">> = (
	props,
): JSX.Element => {
	const rest = omit(props, "class");

	return (
		<li
			data-slot="sidebar-menu-item"
			data-sidebar="menu-item"
			class={cn("group/menu-item relative", props.class)}
			{...rest}
		/>
	);
};

type TSidebarMenuActionProps = {
	showOnHover?: boolean;
};

export const SidebarMenuAction = <TElement extends ValidComponent = "button">(
	props: TPolymorphicProps<TElement, TSidebarMenuActionProps>,
): JSX.Element => {
	const rest = omit(props, "as", "class", "showOnHover");

	return (
		<Polymorphic
			as={props.as ?? "button"}
			data-slot="sidebar-menu-action"
			data-sidebar="menu-action"
			class={cn(
				"absolute top-1.5 right-1 flex aspect-square w-5 items-center justify-center rounded-md p-0 text-sidebar-foreground ring-sidebar-ring outline-hidden transition-transform peer-hover/menu-button:text-sidebar-accent-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 [&>svg]:size-4 [&>svg]:shrink-0",
				"after:absolute after:-inset-2 md:after:hidden",
				"peer-data-[size=sm]/menu-button:top-1",
				"peer-data-[size=default]/menu-button:top-1.5",
				"peer-data-[size=lg]/menu-button:top-2.5",
				"group-data-[collapsible=icon]:hidden",
				props.showOnHover &&
					"group-focus-within/menu-item:opacity-100 group-hover/menu-item:opacity-100 peer-data-[active=true]/menu-button:text-sidebar-accent-foreground data-expanded:opacity-100 md:opacity-0",
				props.class,
			)}
			{...rest}
		/>
	);
};
