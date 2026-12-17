import { useSelector } from "@tanstack/solid-store";
import { type Accessor, onSettled } from "solid-js";
import { match, P } from "ts-pattern";
import { useIsMobile } from "../hooks/use-mobile.ts";
import {
	SIDEBAR_KEYBOARD_SHORTCUT,
	SIDEBAR_STATE,
	type TSidebarContextProps,
	type TSidebarOpenState,
} from "./sidebar-context.ts";
import {
	sidebarOpenMobileSet,
	sidebarOpenSet,
	sidebarStore,
} from "./sidebar-store.ts";

export type TSidebarStateOptions = {
	defaultOpen?: boolean;
	open?: boolean;
	onOpenChange?: (open: boolean) => void;
};

const KEY_EVENT = "keydown";

const isToggleShortcut = (event: KeyboardEvent): boolean =>
	event.key === SIDEBAR_KEYBOARD_SHORTCUT && (event.metaKey || event.ctrlKey);

export const useSidebarState = (
	options: Accessor<TSidebarStateOptions>,
): TSidebarContextProps => {
	const isMobile = useIsMobile();
	const openMobile = useSelector(sidebarStore, (state) => state.openMobile);
	const storedOpen = useSelector(sidebarStore, (state) => state.open);
	const open = (): boolean =>
		options().open ?? storedOpen() ?? options().defaultOpen ?? true;
	const state = (): TSidebarOpenState =>
		open() ? SIDEBAR_STATE.EXPANDED : SIDEBAR_STATE.COLLAPSED;

	const setOpen = (next: boolean): void =>
		match(options().onOpenChange)
			.with(P.nullish, (): void => sidebarOpenSet(next))
			.otherwise((notify): void => notify(next));

	const toggleSidebar = (): void =>
		match(isMobile())
			.with(true, (): void => sidebarOpenMobileSet(!openMobile()))
			.otherwise((): void => setOpen(!open()));

	onSettled((): (() => void) => {
		const handleKeyDown = (event: KeyboardEvent): void =>
			match(isToggleShortcut(event))
				.with(true, (): void => {
					event.preventDefault();
					toggleSidebar();
				})
				.otherwise((): void => undefined);

		window.addEventListener(KEY_EVENT, handleKeyDown);
		return (): void => window.removeEventListener(KEY_EVENT, handleKeyDown);
	});

	return {
		state,
		open,
		setOpen,
		isMobile,
		openMobile,
		setOpenMobile: sidebarOpenMobileSet,
		toggleSidebar,
	};
};
