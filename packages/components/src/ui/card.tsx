import type { ComponentProps, JSX } from "@solidjs/web";
import { type Component, omit } from "solid-js";
import { cn } from "../lib/utils.ts";

const Card: Component<ComponentProps<"div">> = (props): JSX.Element => {
	const rest = omit(props, "class");

	return (
		<div
			data-slot="card"
			class={cn(
				"flex flex-col gap-6 rounded-xl border bg-card py-6 text-card-foreground shadow-sm",
				props.class,
			)}
			{...rest}
		/>
	);
};

const CardHeader: Component<ComponentProps<"div">> = (props): JSX.Element => {
	const rest = omit(props, "class");

	return (
		<div
			data-slot="card-header"
			class={cn(
				"@container/card-header grid auto-rows-min grid-rows-[auto_auto] items-start gap-2 px-6 has-data-[slot=card-action]:grid-cols-[1fr_auto] [.border-b]:pb-6",
				props.class,
			)}
			{...rest}
		/>
	);
};

const CardTitle: Component<ComponentProps<"div">> = (props): JSX.Element => {
	const rest = omit(props, "class");

	return (
		<div
			data-slot="card-title"
			class={cn("leading-none font-semibold", props.class)}
			{...rest}
		/>
	);
};

const CardDescription: Component<ComponentProps<"div">> = (
	props,
): JSX.Element => {
	const rest = omit(props, "class");

	return (
		<div
			data-slot="card-description"
			class={cn("text-sm text-muted-foreground", props.class)}
			{...rest}
		/>
	);
};

const CardAction: Component<ComponentProps<"div">> = (props): JSX.Element => {
	const rest = omit(props, "class");

	return (
		<div
			data-slot="card-action"
			class={cn(
				"col-start-2 row-span-2 row-start-1 self-start justify-self-end",
				props.class,
			)}
			{...rest}
		/>
	);
};

const CardContent: Component<ComponentProps<"div">> = (props): JSX.Element => {
	const rest = omit(props, "class");

	return (
		<div data-slot="card-content" class={cn("px-6", props.class)} {...rest} />
	);
};

const CardFooter: Component<ComponentProps<"div">> = (props): JSX.Element => {
	const rest = omit(props, "class");

	return (
		<div
			data-slot="card-footer"
			class={cn("flex items-center px-6 [.border-t]:pt-6", props.class)}
			{...rest}
		/>
	);
};

export {
	Card,
	CardHeader,
	CardFooter,
	CardTitle,
	CardAction,
	CardDescription,
	CardContent,
};
