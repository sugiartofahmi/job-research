import { Store } from "@tanstack/store";
import { THEME, THEME_STORAGE_KEY, type TTheme } from "#/libs/theme/theme.ts";

const themeApplyDark = (): void => {
	document.documentElement.classList.add(THEME.DARK);
	localStorage.setItem(THEME_STORAGE_KEY, THEME.DARK);
};

export const themeStore = new Store<TTheme>(THEME.DARK);

export const themeSet = (_theme: TTheme): void => {
	themeApplyDark();
	themeStore.setState(() => THEME.DARK);
};

export const themeToggle = (): void => {
	themeSet(THEME.DARK);
};
