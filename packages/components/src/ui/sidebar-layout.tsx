import { Polymorphic } from "@kobalte/core/polymorphic";
import type { ComponentProps, JSX, ValidComponent } from "@solidjs/web";
import { type Component, omit } from "solid-js";
import type { TPolymorphicProps } from "../lib/polymorphic.ts";
import { cn } from "../lib/utils.ts";
import { Input } from "./input.tsx";
import { Separator } from "./separator.tsx";

export const SidebarInput: Component<ComponentProps<typeof Input>> = (
	props,
): JSX.Element => {
	const rest = omit(props, "class");

	return (
		<Input
			data-slot="sidebar-input"
			data-sidebar="input"
			class={cn("h-8 w-full bg-background shadow-none", props.class)}
			{...rest}
		/>
	);
};

export const SidebarHeader: Component<ComponentProps<"div">> = (
	props,
): JSX.Element => {
	const rest = omit(props, "class");

	return (
		<div
			data-slot="sidebar-header"
			data-sidebar="header"
			class={cn("flex flex-col gap-2 p-2", props.class)}
			{...rest}
		/>
	);
};

export const SidebarFooter: Component<ComponentProps<"div">> = (
	props,
): JSX.Element => {
	const rest = omit(props, "class");

	return (
		<div
			data-slot="sidebar-footer"
			data-sidebar="footer"
			class={cn("flex flex-col gap-2 p-2", props.class)}
			{...rest}
		/>
	);
};

export const SidebarSeparator: Component<ComponentProps<typeof Separator>> = (
	props,
): JSX.Element => {
	const rest = omit(props, "class");

	return (
		<Separator
			data-slot="sidebar-separator"
			data-sidebar="separator"
			class={cn("mx-2 w-auto bg-sidebar-border", props.class)}
			{...rest}
		/>
	);
};

export const SidebarContent: Component<ComponentProps<"div">> = (
	props,
): JSX.Element => {
	const rest = omit(props, "class");

	return (
		<div
			data-slot="sidebar-content"
			data-sidebar="content"
			class={cn(
				"flex min-h-0 flex-1 flex-col gap-2 overflow-auto group-data-[collapsible=icon]:overflow-hidden",
				props.class,
			)}
			{...rest}
		/>
	);
};

export const SidebarGroup: Component<ComponentProps<"div">> = (
	props,
): JSX.Element => {
	const rest = omit(props, "class");

	return (
		<div
			data-slot="sidebar-group"
			data-sidebar="group"
			class={cn("relative flex w-full min-w-0 flex-col p-2", props.class)}
			{...rest}
		/>
	);
};

export const SidebarGroupLabel = <TElement extends ValidComponent = "div">(
	props: TPolymorphicProps<TElement>,
): JSX.Element => {
	const rest = omit(props, "as", "class");

	return (
		<Polymorphic
			as={props.as ?? "div"}
			data-slot="sidebar-group-label"
			data-sidebar="group-label"
			class={cn(
				"flex h-8 shrink-0 items-center rounded-md px-2 text-xs font-medium text-sidebar-foreground/70 ring-sidebar-ring outline-hidden transition-[margin,opacity] duration-200 ease-linear focus-visible:ring-2 [&>svg]:size-4 [&>svg]:shrink-0",
				"group-data-[collapsible=icon]:-mt-8 group-data-[collapsible=icon]:opacity-0",
				props.class,
			)}
			{...rest}
		/>
	);
};

export const SidebarGroupAction = <TElement extends ValidComponent = "button">(
	props: TPolymorphicProps<TElement>,
): JSX.Element => {
	const rest = omit(props, "as", "class");

	return (
		<Polymorphic
			as={props.as ?? "button"}
			data-slot="sidebar-group-action"
			data-sidebar="group-action"
			class={cn(
				"absolute top-3.5 right-3 flex aspect-square w-5 items-center justify-center rounded-md p-0 text-sidebar-foreground ring-sidebar-ring outline-hidden transition-transform hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 [&>svg]:size-4 [&>svg]:shrink-0",
				"after:absolute after:-inset-2 md:after:hidden",
				"group-data-[collapsible=icon]:hidden",
				props.class,
			)}
			{...rest}
		/>
	);
};

export const SidebarGroupContent: Component<ComponentProps<"div">> = (
	props,
): JSX.Element => {
	const rest = omit(props, "class");

	return (
		<div
			data-slot="sidebar-group-content"
			data-sidebar="group-content"
			class={cn("w-full text-sm", props.class)}
			{...rest}
		/>
	);
};
