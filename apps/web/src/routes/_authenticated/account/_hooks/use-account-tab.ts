import { getRouteApi } from "@tanstack/solid-router";
import type { Accessor } from "solid-js";
import { match } from "ts-pattern";
import {
	ACCOUNT_TAB,
	type TAccountTab,
} from "#/routes/_authenticated/account/_constants/account-tab.ts";

const accountRouteApi = getRouteApi("/_authenticated/account/");

export type TAccountTabState = {
	tab: Accessor<TAccountTab>;
	onTabChange: (next: string) => void;
};

const tabOf = (value: string): TAccountTab =>
	match(value)
		.with(ACCOUNT_TAB.SECURITY, (): TAccountTab => ACCOUNT_TAB.SECURITY)
		.with(ACCOUNT_TAB.SESSIONS, (): TAccountTab => ACCOUNT_TAB.SESSIONS)
		.otherwise((): TAccountTab => ACCOUNT_TAB.PROFILE);

export const useAccountTab = (): TAccountTabState => {
	const navigate = accountRouteApi.useNavigate();
	const search = accountRouteApi.useSearch();

	return {
		tab: (): TAccountTab => search().tab ?? ACCOUNT_TAB.PROFILE,
		onTabChange: (next: string): void =>
			void navigate({ search: { tab: tabOf(next) }, replace: true }),
	};
};
