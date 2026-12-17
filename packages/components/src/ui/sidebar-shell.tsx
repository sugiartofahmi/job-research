import type { ComponentProps, JSX } from "@solidjs/web";
import { type Component, Match, omit, Switch } from "solid-js";
import { match } from "ts-pattern";
import { UI_MESSAGE } from "../lib/messages.ts";
import { cn } from "../lib/utils.ts";
import {
	Sheet,
	SheetContent,
	SheetDescription,
	SheetHeader,
	SheetTitle,
} from "./sheet.tsx";
import {
	SIDEBAR_COLLAPSIBLE,
	SIDEBAR_SIDE,
	SIDEBAR_STATE,
	SIDEBAR_VARIANT,
	SIDEBAR_WIDTH_MOBILE,
	type TSidebarCollapsible,
	type TSidebarSide,
	type TSidebarVariant,
	useSidebar,
} from "./sidebar-context.ts";

type TSidebarProps = ComponentProps<"div"> & {
	side?: TSidebarSide;
	variant?: TSidebarVariant;
	collapsible?: TSidebarCollapsible;
};

type TSidebarMobileProps = {
	side: TSidebarSide;
	children: JSX.Element;
};

type TSidebarDesktopProps = ComponentProps<"div"> & {
	side: TSidebarSide;
	variant: TSidebarVariant;
	collapsible: TSidebarCollapsible;
};

const isFramed = (variant: TSidebarVariant): boolean =>
	match(variant)
		.with(SIDEBAR_VARIANT.FLOATING, (): boolean => true)
		.with(SIDEBAR_VARIANT.INSET, (): boolean => true)
		.otherwise((): boolean => false);

const SidebarStatic: Component<ComponentProps<"div">> = (
	props,
): JSX.Element => {
	const rest = omit(props, "class");

	return (
		<div
			data-slot="sidebar"
			class={cn(
				"flex h-full w-(--sidebar-width) flex-col bg-sidebar text-sidebar-foreground",
				props.class,
			)}
			{...rest}
		/>
	);
};

const SidebarMobile: Component<TSidebarMobileProps> = (props): JSX.Element => {
	const sidebar = useSidebar();

	return (
		<Sheet open={sidebar.openMobile()} onOpenChange={sidebar.setOpenMobile}>
			<SheetContent
				data-sidebar="sidebar"
				data-slot="sidebar"
				data-mobile="true"
				showCloseButton={false}
				class="w-(--sidebar-width) bg-sidebar p-0 text-sidebar-foreground"
				style={{ "--sidebar-width": SIDEBAR_WIDTH_MOBILE }}
				side={props.side}
			>
				<SheetHeader class="sr-only">
					<SheetTitle>{UI_MESSAGE.SIDEBAR_TITLE}</SheetTitle>
					<SheetDescription>{UI_MESSAGE.SIDEBAR_DESCRIPTION}</SheetDescription>
				</SheetHeader>
				<div class="flex h-full w-full flex-col">{props.children}</div>
			</SheetContent>
		</Sheet>
	);
};

const SidebarDesktop: Component<TSidebarDesktopProps> = (
	props,
): JSX.Element => {
	const rest = omit(
		props,
		"class",
		"children",
		"side",
		"variant",
		"collapsible",
	);
	const sidebar = useSidebar();

	return (
		<div
			class="group peer hidden text-sidebar-foreground md:block"
			data-state={sidebar.state()}
			data-collapsible={
				sidebar.state() === SIDEBAR_STATE.COLLAPSED ? props.collapsible : ""
			}
			data-variant={props.variant}
			data-side={props.side}
			data-slot="sidebar"
		>
			<div
				data-slot="sidebar-gap"
				class={cn(
					"relative w-(--sidebar-width) bg-transparent transition-[width] duration-200 ease-linear",
					"group-data-[collapsible=offcanvas]:w-0",
					"group-data-[side=right]:rotate-180",
					isFramed(props.variant)
						? "group-data-[collapsible=icon]:w-[calc(var(--sidebar-width-icon)+(--spacing(4)))]"
						: "group-data-[collapsible=icon]:w-(--sidebar-width-icon)",
				)}
			/>
			<div
				data-slot="sidebar-container"
				class={cn(
					"fixed inset-y-0 z-10 hidden h-svh w-(--sidebar-width) transition-[left,right,width] duration-200 ease-linear md:flex",
					props.side === SIDEBAR_SIDE.LEFT
						? "left-0 group-data-[collapsible=offcanvas]:left-[calc(var(--sidebar-width)*-1)]"
						: "right-0 group-data-[collapsible=offcanvas]:right-[calc(var(--sidebar-width)*-1)]",
					isFramed(props.variant)
						? "p-2 group-data-[collapsible=icon]:w-[calc(var(--sidebar-width-icon)+(--spacing(4))+2px)]"
						: "group-data-[collapsible=icon]:w-(--sidebar-width-icon) group-data-[side=left]:border-r group-data-[side=right]:border-l",
					props.class,
				)}
				{...rest}
			>
				<div
					data-sidebar="sidebar"
					data-slot="sidebar-inner"
					class="flex h-full w-full flex-col bg-sidebar group-data-[variant=floating]:rounded-lg group-data-[variant=floating]:border group-data-[variant=floating]:border-sidebar-border group-data-[variant=floating]:shadow-sm"
				>
					{props.children}
				</div>
			</div>
		</div>
	);
};

export const Sidebar: Component<TSidebarProps> = (props): JSX.Element => {
	const rest = omit(props, "side", "variant", "collapsible");
	const sidebar = useSidebar();
	const side = (): TSidebarSide => props.side ?? SIDEBAR_SIDE.LEFT;

	return (
		<Switch
			fallback={
				<SidebarDesktop
					side={side()}
					variant={props.variant ?? SIDEBAR_VARIANT.SIDEBAR}
					collapsible={props.collapsible ?? SIDEBAR_COLLAPSIBLE.OFFCANVAS}
					{...rest}
				/>
			}
		>
			<Match when={props.collapsible === SIDEBAR_COLLAPSIBLE.NONE}>
				<SidebarStatic {...rest} />
			</Match>
			<Match when={sidebar.isMobile()}>
				<SidebarMobile side={side()}>{props.children}</SidebarMobile>
			</Match>
		</Switch>
	);
};
