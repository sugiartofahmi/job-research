import type { TSearchControl } from "#/libs/forms/use-search-form.ts";
import { USER_MESSAGE } from "@app/messages";
import type { TUserListInput, TUserSort } from "@app/schemas";
import { D } from "@mobily/ts-belt";
import type { UseMutationResult } from "@tanstack/solid-query";
import { getRouteApi } from "@tanstack/solid-router";
import type { Accessor } from "solid-js";
import { match } from "ts-pattern";
import { useSession } from "#/libs/auth/use-session.ts";
import { orpc } from "#/libs/orpc/client.ts";
import { useProcedureMutation } from "#/libs/orpc/procedure-mutation.ts";
import {
	procedureQueryOptions,
	type TProcedureQueryOptions,
	useLoadedData,
} from "#/libs/orpc/procedure-query.ts";
import type {
	TClientErrors,
	TClientInputs,
	TClientOutputs,
} from "#/libs/orpc/types.ts";
import { withInstantRange } from "#/libs/table/day-range.ts";
import type { TListChange } from "#/libs/table/list-patch.ts";

type TUserIn = TClientInputs["user"];
type TUserOut = TClientOutputs["user"];
type TUserErr = TClientErrors["user"];

const listRouteApi = getRouteApi("/_authenticated/users/");
const editRouteApi = getRouteApi("/_authenticated/users/$userId");

export const userAndRoleKeys = (): readonly (readonly unknown[])[] => [
	orpc.user.key(),
	orpc.role.key(),
];

export const userListOptions = (
	input: TUserListInput,
): TProcedureQueryOptions<TUserOut["list"], TUserErr["list"]> =>
	procedureQueryOptions(orpc.user.list, input);

export const userGetOptions = (
	id: string,
): TProcedureQueryOptions<TUserOut["get"], TUserErr["get"]> =>
	procedureQueryOptions(orpc.user.get, { id });

export const useUserList = (): Accessor<TUserOut["list"]> => {
	const search = listRouteApi.useSearch();

	return useLoadedData(() => userListOptions(withInstantRange(search())));
};

export const useUserGet = (): Accessor<TUserOut["get"]> => {
	const params = editRouteApi.useParams();

	return useLoadedData(() => userGetOptions(params().userId));
};

export const useUserSearch = (): TSearchControl => {
	const navigate = listRouteApi.useNavigate();
	const search = listRouteApi.useSearch();

	return {
		value: (): string => search().search ?? "",
		onChange: (next: string): void => {
			const value = match(next)
				.with("", () => undefined)
				.otherwise((text) => text);
			void navigate({
				search: (prev) => D.merge(prev, { search: value, page: 1 }),
			});
		},
	};
};

export const useUserListChange = (): TListChange<TUserSort> => {
	const navigate = listRouteApi.useNavigate();
	return (patch): void => {
		void navigate({ search: (prev) => D.merge(prev, patch) });
	};
};

export const useIsSelf = (): ((id: string) => boolean) => {
	const session = useSession();
	return (id: string): boolean => session()?.user.id === id;
};

export const useUserCreate = (
	onDone: () => void,
): UseMutationResult<
	TUserOut["create"],
	TUserErr["create"],
	TUserIn["create"]
> =>
	useProcedureMutation(orpc.user.create, {
		message: USER_MESSAGE.CREATED,
		invalidates: userAndRoleKeys(),
		onDone,
	});

export const useUserUpdate = (
	onDone: () => void,
): UseMutationResult<
	TUserOut["update"],
	TUserErr["update"],
	TUserIn["update"]
> =>
	useProcedureMutation(orpc.user.update, {
		message: USER_MESSAGE.UPDATED,
		invalidates: userAndRoleKeys(),
		onDone,
	});

export const useUserPasswordReset = (
	onDone: () => void,
): UseMutationResult<
	TUserOut["resetPassword"],
	TUserErr["resetPassword"],
	TUserIn["resetPassword"]
> =>
	useProcedureMutation(orpc.user.resetPassword, {
		message: USER_MESSAGE.PASSWORD_RESET,
		invalidates: [],
		onDone,
	});

export const useUserDelete = (): UseMutationResult<
	TUserOut["remove"],
	TUserErr["remove"],
	TUserIn["remove"]
> =>
	useProcedureMutation(orpc.user.remove, {
		message: USER_MESSAGE.DELETED,
		invalidates: userAndRoleKeys(),
	});
