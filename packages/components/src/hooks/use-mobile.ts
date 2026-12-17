import { useSelector } from "@tanstack/solid-store";
import type { Accessor } from "solid-js";
import { sidebarStore } from "../ui/sidebar-store.ts";

export const useIsMobile = (): Accessor<boolean> =>
	useSelector(sidebarStore, (state) => state.isMobile);
