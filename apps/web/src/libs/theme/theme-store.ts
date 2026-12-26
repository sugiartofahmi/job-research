import { Store } from "@tanstack/store";
import { THEME, THEME_STORAGE_KEY, type TTheme } from "#/libs/theme/theme.ts";

export const themeApplyDark = (): void => {
	const hasDocument = typeof document !== "undefined";
	if (hasDocument) {
		document.documentElement.classList.add(THEME.DARK);
	}
	const hasStorage = typeof localStorage !== "undefined";
	if (hasStorage) {
		localStorage.setItem(THEME_STORAGE_KEY, THEME.DARK);
	}
};

themeApplyDark();

export const themeStore = new Store<TTheme>(THEME.DARK);
