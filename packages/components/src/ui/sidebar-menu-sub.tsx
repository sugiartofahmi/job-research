import { Polymorphic } from "@kobalte/core/polymorphic";
import type { ComponentProps, JSX, ValidComponent } from "@solidjs/web";
import { type Component, omit, Show } from "solid-js";
import type { TPolymorphicProps } from "../lib/polymorphic.ts";
import { cn } from "../lib/utils.ts";
import { Skeleton } from "./skeleton.tsx";

const SKELETON_WIDTH_MIN_PERCENT = 50;
const SKELETON_WIDTH_RANGE_PERCENT = 40;

type TSidebarMenuSkeletonProps = ComponentProps<"div"> & {
	showIcon?: boolean;
};

type TSidebarMenuSubButtonProps = {
	size?: "sm" | "md";
	isActive?: boolean;
};

export const SidebarMenuBadge: Component<ComponentProps<"div">> = (
	props,
): JSX.Element => {
	const rest = omit(props, "class");

	return (
		<div
			data-slot="sidebar-menu-badge"
			data-sidebar="menu-badge"
			class={cn(
				"pointer-events-none absolute right-1 flex h-5 min-w-5 items-center justify-center rounded-md px-1 text-xs font-medium text-sidebar-foreground tabular-nums select-none",
				"peer-hover/menu-button:text-sidebar-accent-foreground peer-data-[active=true]/menu-button:text-sidebar-accent-foreground",
				"peer-data-[size=sm]/menu-button:top-1",
				"peer-data-[size=default]/menu-button:top-1.5",
				"peer-data-[size=lg]/menu-button:top-2.5",
				"group-data-[collapsible=icon]:hidden",
				props.class,
			)}
			{...rest}
		/>
	);
};

export const SidebarMenuSkeleton: Component<TSidebarMenuSkeletonProps> = (
	props,
): JSX.Element => {
	const rest = omit(props, "class", "showIcon");

	const width = `${Math.floor(Math.random() * SKELETON_WIDTH_RANGE_PERCENT) + SKELETON_WIDTH_MIN_PERCENT}%`;

	return (
		<div
			data-slot="sidebar-menu-skeleton"
			data-sidebar="menu-skeleton"
			class={cn("flex h-8 items-center gap-2 rounded-md px-2", props.class)}
			{...rest}
		>
			<Show when={props.showIcon}>
				<Skeleton class="size-4 rounded-md" data-sidebar="menu-skeleton-icon" />
			</Show>
			<Skeleton
				class="h-4 max-w-(--skeleton-width) flex-1"
				data-sidebar="menu-skeleton-text"
				style={{ "--skeleton-width": width }}
			/>
		</div>
	);
};

export const SidebarMenuSub: Component<ComponentProps<"ul">> = (
	props,
): JSX.Element => {
	const rest = omit(props, "class");

	return (
		<ul
			data-slot="sidebar-menu-sub"
			data-sidebar="menu-sub"
			class={cn(
				"mx-3.5 flex min-w-0 translate-x-px flex-col gap-1 border-l border-sidebar-border px-2.5 py-0.5",
				"group-data-[collapsible=icon]:hidden",
				props.class,
			)}
			{...rest}
		/>
	);
};

export const SidebarMenuSubItem: Component<ComponentProps<"li">> = (
	props,
): JSX.Element => {
	const rest = omit(props, "class");

	return (
		<li
			data-slot="sidebar-menu-sub-item"
			data-sidebar="menu-sub-item"
			class={cn("group/menu-sub-item relative", props.class)}
			{...rest}
		/>
	);
};

export const SidebarMenuSubButton = <TElement extends ValidComponent = "a">(
	props: TPolymorphicProps<TElement, TSidebarMenuSubButtonProps>,
): JSX.Element => {
	const rest = omit(props, "as", "class", "size", "isActive");
	const size = (): "sm" | "md" => props.size ?? "md";

	return (
		<Polymorphic
			as={props.as ?? "a"}
			data-slot="sidebar-menu-sub-button"
			data-sidebar="menu-sub-button"
			data-size={size()}
			data-active={props.isActive ? "true" : "false"}
			class={cn(
				"flex h-7 min-w-0 -translate-x-px items-center gap-2 overflow-hidden rounded-md px-2 text-sidebar-foreground ring-sidebar-ring outline-hidden hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 active:bg-sidebar-accent active:text-sidebar-accent-foreground disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 [&>span:last-child]:truncate [&>svg]:size-4 [&>svg]:shrink-0 [&>svg]:text-sidebar-accent-foreground",
				"data-[active=true]:bg-sidebar-accent data-[active=true]:text-sidebar-accent-foreground",
				size() === "sm" ? "text-xs" : "text-sm",
				"group-data-[collapsible=icon]:hidden",
				props.class,
			)}
			{...rest}
		/>
	);
};
