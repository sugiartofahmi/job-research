import { type TUser, type TUserStatus, USER_STATUS } from "@app/schemas";
import type { Accessor } from "solid-js";
import {
	type TConfirmedAction,
	useConfirmedAction,
} from "#/routes/_authenticated/_hooks/use-confirmed-action.ts";
import {
	useUserDeactivate,
	useUserReactivate,
} from "#/routes/_authenticated/users/_hooks/use-user-admin.ts";
import { userStatusOf } from "#/routes/_authenticated/users/_utils/user-status.ts";

export type TUserAccess = {
	status: Accessor<TUserStatus>;
	deactivated: Accessor<boolean>;
	pending: Accessor<boolean>;
	confirm: TConfirmedAction<void>;
};

export const useUserAccess = (user: Accessor<TUser>): TUserAccess => {
	const userDeactivate = useUserDeactivate();
	const userReactivate = useUserReactivate();
	const status = (): TUserStatus => userStatusOf(user());
	const deactivated = (): boolean => status() === USER_STATUS.DEACTIVATED;
	const confirm = useConfirmedAction<void>((): void =>
		deactivated()
			? void userReactivate.mutate({ id: user().id })
			: void userDeactivate.mutate({ id: user().id }),
	);

	return {
		status,
		deactivated,
		pending: (): boolean =>
			userDeactivate.isPending || userReactivate.isPending,
		confirm,
	};
};
