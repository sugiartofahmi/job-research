import { USER_MESSAGE } from "@app/messages";
import {
	type UseMutationResult,
	type UseQueryResult,
	useQuery,
} from "@tanstack/solid-query";
import type { Accessor } from "solid-js";
import { orpc } from "#/libs/orpc/client.ts";
import { useProcedureMutation } from "#/libs/orpc/procedure-mutation.ts";
import { procedureQueryOptions } from "#/libs/orpc/procedure-query.ts";
import type {
	TClientErrors,
	TClientInputs,
	TClientOutputs,
} from "#/libs/orpc/types.ts";
import { userAndRoleKeys } from "#/routes/_authenticated/users/_hooks/use-users.ts";

type TUserIn = TClientInputs["user"];
type TUserOut = TClientOutputs["user"];
type TUserErr = TClientErrors["user"];

export const useUserSessions = (
	id: Accessor<string>,
): UseQueryResult<TUserOut["sessions"], TUserErr["sessions"]> =>
	useQuery(() => procedureQueryOptions(orpc.user.sessions, { id: id() }));

export const useUserInvite = (
	onDone: () => void,
): UseMutationResult<
	TUserOut["invite"],
	TUserErr["invite"],
	TUserIn["invite"]
> =>
	useProcedureMutation(orpc.user.invite, {
		message: USER_MESSAGE.INVITED,
		invalidates: userAndRoleKeys(),
		onDone,
	});

export const useUserDeactivate = (): UseMutationResult<
	TUserOut["deactivate"],
	TUserErr["deactivate"],
	TUserIn["deactivate"]
> =>
	useProcedureMutation(orpc.user.deactivate, {
		message: USER_MESSAGE.DEACTIVATED,
		invalidates: userAndRoleKeys(),
	});

export const useUserReactivate = (): UseMutationResult<
	TUserOut["reactivate"],
	TUserErr["reactivate"],
	TUserIn["reactivate"]
> =>
	useProcedureMutation(orpc.user.reactivate, {
		message: USER_MESSAGE.REACTIVATED,
		invalidates: userAndRoleKeys(),
	});

export const useUserSessionRevoke = (): UseMutationResult<
	TUserOut["sessionRevoke"],
	TUserErr["sessionRevoke"],
	TUserIn["sessionRevoke"]
> =>
	useProcedureMutation(orpc.user.sessionRevoke, {
		message: USER_MESSAGE.SESSION_REVOKED,
		invalidates: userAndRoleKeys(),
	});

export const useUserSessionsRevoke = (): UseMutationResult<
	TUserOut["sessionsRevoke"],
	TUserErr["sessionsRevoke"],
	TUserIn["sessionsRevoke"]
> =>
	useProcedureMutation(orpc.user.sessionsRevoke, {
		message: USER_MESSAGE.SESSIONS_REVOKED,
		invalidates: userAndRoleKeys(),
	});

export const useUserTwoFactorReset = (): UseMutationResult<
	TUserOut["twoFactorReset"],
	TUserErr["twoFactorReset"],
	TUserIn["twoFactorReset"]
> =>
	useProcedureMutation(orpc.user.twoFactorReset, {
		message: USER_MESSAGE.TWO_FACTOR_RESET_DONE,
		invalidates: userAndRoleKeys(),
	});
