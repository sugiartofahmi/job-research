import { useSelector } from "@tanstack/solid-store";
import type { Accessor } from "solid-js";
import { THEME } from "#/libs/theme/theme.ts";
import { themeStore } from "#/libs/theme/theme-store.ts";

type TUseTheme = {
	isDark: Accessor<boolean>;
};

export const useTheme = (): TUseTheme => ({
	isDark: useSelector(themeStore, (theme): boolean => theme === THEME.DARK),
});
