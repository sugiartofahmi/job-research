import { Polymorphic } from "@kobalte/core/polymorphic";
import { ChevronRight, Ellipsis } from "@lucide/solid";
import type { ComponentProps, JSX, ValidComponent } from "@solidjs/web";
import { type Component, omit } from "solid-js";
import { UI_MESSAGE } from "../lib/messages.ts";
import type { TPolymorphicProps } from "../lib/polymorphic.ts";
import { cn } from "../lib/utils.ts";

const Breadcrumb: Component<ComponentProps<"nav">> = (props): JSX.Element => {
	return (
		<nav aria-label={UI_MESSAGE.BREADCRUMB} data-slot="breadcrumb" {...props} />
	);
};

const BreadcrumbList: Component<ComponentProps<"ol">> = (
	props,
): JSX.Element => {
	const rest = omit(props, "class");

	return (
		<ol
			data-slot="breadcrumb-list"
			class={cn(
				"flex flex-wrap items-center gap-1.5 text-sm break-words text-muted-foreground sm:gap-2.5",
				props.class,
			)}
			{...rest}
		/>
	);
};

const BreadcrumbItem: Component<ComponentProps<"li">> = (
	props,
): JSX.Element => {
	const rest = omit(props, "class");

	return (
		<li
			data-slot="breadcrumb-item"
			class={cn("inline-flex items-center gap-1.5", props.class)}
			{...rest}
		/>
	);
};

const BreadcrumbLink = <TElement extends ValidComponent = "a">(
	props: TPolymorphicProps<TElement>,
): JSX.Element => {
	const rest = omit(props, "as", "class");

	return (
		<Polymorphic
			as={props.as ?? "a"}
			data-slot="breadcrumb-link"
			class={cn("transition-colors hover:text-foreground", props.class)}
			{...rest}
		/>
	);
};

const BreadcrumbPage: Component<ComponentProps<"span">> = (
	props,
): JSX.Element => {
	const rest = omit(props, "class");

	return (
		<span
			data-slot="breadcrumb-page"
			aria-current="page"
			class={cn("font-normal text-foreground", props.class)}
			{...rest}
		/>
	);
};

const BreadcrumbSeparator: Component<ComponentProps<"li">> = (
	props,
): JSX.Element => {
	const rest = omit(props, "class", "children");

	return (
		<li
			data-slot="breadcrumb-separator"
			role="presentation"
			aria-hidden="true"
			class={cn("[&>svg]:size-3.5", props.class)}
			{...rest}
		>
			{props.children ?? <ChevronRight />}
		</li>
	);
};

const BreadcrumbEllipsis: Component<ComponentProps<"span">> = (
	props,
): JSX.Element => {
	const rest = omit(props, "class");

	return (
		<span
			data-slot="breadcrumb-ellipsis"
			role="presentation"
			aria-hidden="true"
			class={cn("flex size-9 items-center justify-center", props.class)}
			{...rest}
		>
			<Ellipsis class="size-4" />
			<span class="sr-only">{UI_MESSAGE.MORE}</span>
		</span>
	);
};

export {
	Breadcrumb,
	BreadcrumbList,
	BreadcrumbItem,
	BreadcrumbLink,
	BreadcrumbPage,
	BreadcrumbSeparator,
	BreadcrumbEllipsis,
};
