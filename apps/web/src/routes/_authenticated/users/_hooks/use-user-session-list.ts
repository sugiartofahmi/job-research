import { A } from "@mobily/ts-belt";
import type { Accessor } from "solid-js";
import type { TClientOutputs } from "#/libs/orpc/types.ts";
import {
	useUserSessionRevoke,
	useUserSessions,
	useUserSessionsRevoke,
} from "#/routes/_authenticated/users/_hooks/use-user-admin.ts";

export type TUserSession = TClientOutputs["user"]["sessions"][number];

export type TUserSessionList = {
	sessions: Accessor<readonly TUserSession[]>;
	isLoading: Accessor<boolean>;
	isError: Accessor<boolean>;
	isEmpty: Accessor<boolean>;
	pending: Accessor<boolean>;
	revokingId: Accessor<string | null>;
	revokingAll: Accessor<boolean>;
	revoke: (sessionId: string) => void;
	revokeAll: () => void;
};

export const useUserSessionList = (
	userId: Accessor<string>,
): TUserSessionList => {
	const query = useUserSessions(userId);
	const revoke = useUserSessionRevoke();
	const revokeAll = useUserSessionsRevoke();
	const sessions = (): readonly TUserSession[] =>
		query.isPending || query.isError ? [] : query.data;

	return {
		sessions,
		isLoading: (): boolean => query.isLoading,
		isError: (): boolean => query.isError,
		isEmpty: (): boolean => A.isEmpty(sessions()),
		pending: (): boolean => revoke.isPending || revokeAll.isPending,
		revokingId: (): string | null =>
			revoke.isPending ? (revoke.variables?.sessionId ?? null) : null,
		revokingAll: (): boolean => revokeAll.isPending,
		revoke: (sessionId: string): void =>
			void revoke.mutate({ id: userId(), sessionId }),
		revokeAll: (): void => void revokeAll.mutate({ id: userId() }),
	};
};
