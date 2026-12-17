import { useSelector } from "@tanstack/solid-store";
import type { Accessor } from "solid-js";
import { THEME } from "#/libs/theme/theme.ts";
import { themeStore, themeToggle } from "#/libs/theme/theme-store.ts";

type TUseTheme = {
	isDark: Accessor<boolean>;
	toggle: () => void;
};

export const useTheme = (): TUseTheme => ({
	isDark: useSelector(themeStore, (theme): boolean => theme === THEME.DARK),
	toggle: themeToggle,
});
