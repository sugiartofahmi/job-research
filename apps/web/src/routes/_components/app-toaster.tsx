import type { JSX } from "@solidjs/web";
import { useSelector } from "@tanstack/solid-store";
import type { Component } from "solid-js";
import { Toaster } from "solid-sonner";
import { themeStore } from "#/libs/theme/theme-store.ts";

export const AppToaster: Component = (): JSX.Element => {
	const theme = useSelector(themeStore);

	return <Toaster theme={theme()} richColors closeButton />;
};
