import {
	MOTION_FOLLOW,
	MOTION_GLIDE,
} from "@app/components/motion/motion-tokens";
import {
	SidebarGroup,
	SidebarGroupContent,
	SidebarGroupLabel,
	SidebarMenu,
	SidebarMenuButton,
	SidebarMenuItem,
} from "@app/components/ui/sidebar";
import { motion } from "@app/solid/motion";
import { Dynamic, type JSX } from "@solidjs/web";
import { Link } from "@tanstack/solid-router";
import { type Component, For, Show } from "solid-js";
import {
	NAV_ACTIVE_LAYOUT_ID,
	NAV_HOVER_LAYOUT_ID,
	type TNavGroup,
	type TNavItem,
} from "#/routes/_authenticated/_constants/nav.ts";
import { useNavGroups } from "#/routes/_authenticated/_hooks/use-nav-groups.ts";
import {
	type TNavHover,
	useNavHover,
} from "#/routes/_authenticated/_hooks/use-nav-hover.ts";
import {
	type TNavSelection,
	useNavSelection,
} from "#/routes/_authenticated/_hooks/use-nav-selection.ts";

type TNavPointerProps = {
	selection: TNavSelection;
	hover: TNavHover;
};

type TNavEntryProps = TNavPointerProps & {
	item: TNavItem;
};

type TNavGroupMenuProps = TNavPointerProps & {
	group: TNavGroup;
};

const NavEntry: Component<TNavEntryProps> = (props): JSX.Element => {
	const isActive = (): boolean => props.selection.isActive(props.item.to);

	return (
		<SidebarMenuItem
			onMouseEnter={() => props.hover.onEnter(props.item.to)}
			onFocusIn={() => props.hover.onEnter(props.item.to)}
		>
			<Show when={props.hover.target() === props.item.to}>
				<motion.span
					layoutId={NAV_HOVER_LAYOUT_ID}
					class="absolute inset-0 z-0 rounded-md bg-sidebar-accent/50"
					initial={false}
					animate={{ opacity: props.hover.visible() ? 1 : 0 }}
					transition={MOTION_FOLLOW}
				/>
			</Show>
			<Show when={isActive()}>
				<motion.span
					layoutId={NAV_ACTIVE_LAYOUT_ID}
					class="absolute inset-0 z-0 rounded-md bg-sidebar-accent shadow-sm"
					transition={MOTION_GLIDE}
				/>
			</Show>
			<SidebarMenuButton
				as={Link}
				to={props.item.to}
				tooltip={props.item.label}
				isActive={isActive()}
				class="relative z-10 transition-[width,height,padding,color] duration-300 hover:bg-transparent active:bg-transparent data-[active=true]:bg-transparent"
			>
				<Dynamic component={props.item.icon} />
				<span>{props.item.label}</span>
			</SidebarMenuButton>
		</SidebarMenuItem>
	);
};

const NavGroupMenu: Component<TNavGroupMenuProps> = (props): JSX.Element => (
	<SidebarMenu
		onMouseLeave={() => props.hover.onLeave()}
		onFocusOut={(event) =>
			props.hover.onFocusLeave(event.currentTarget, event.relatedTarget)
		}
	>
		<For each={props.group.items}>
			{(item): JSX.Element => (
				<NavEntry item={item} selection={props.selection} hover={props.hover} />
			)}
		</For>
	</SidebarMenu>
);

export const AppSidebarNav: Component = (): JSX.Element => {
	const groups = useNavGroups();
	const selection = useNavSelection();
	const hover = useNavHover();

	return (
		<For each={groups()} keyed={(group): string => group.label}>
			{(group): JSX.Element => (
				<SidebarGroup>
					<SidebarGroupLabel>{group().label}</SidebarGroupLabel>
					<SidebarGroupContent>
						<NavGroupMenu group={group()} selection={selection} hover={hover} />
					</SidebarGroupContent>
				</SidebarGroup>
			)}
		</For>
	);
};
