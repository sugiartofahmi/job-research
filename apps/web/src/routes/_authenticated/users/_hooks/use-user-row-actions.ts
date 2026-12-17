import { usePermissions } from "@app/components/guard/use-permissions";
import { APP_MESSAGE, USER_MESSAGE } from "@app/messages";
import { PERMISSION } from "@app/permissions";
import type { TUser } from "@app/schemas";
import { useNavigate } from "@tanstack/solid-router";
import { Pencil, Trash2, UserCheck, UserX } from "@lucide/solid";
import type { Accessor } from "solid-js";
import {
	ROW_ACTION,
	type TRowAction,
} from "#/routes/_authenticated/_constants/row-action.ts";
import type { TConfirmedAction } from "#/routes/_authenticated/_hooks/use-confirmed-action.ts";
import { useConfirmedAction } from "#/routes/_authenticated/_hooks/use-confirmed-action.ts";
import { useRowDeleteConfirm } from "#/routes/_authenticated/_hooks/use-row-delete-confirm.ts";
import {
	useUserDeactivate,
	useUserReactivate,
} from "#/routes/_authenticated/users/_hooks/use-user-admin.ts";
import { useUserDelete } from "#/routes/_authenticated/users/_hooks/use-users.ts";

const USER_OPEN_PERMISSIONS = [
	PERMISSION.USER_READ,
	PERMISSION.USER_UPDATE,
	PERMISSION.ROLE_READ,
];

export type TUserRowActions = {
	actions: Accessor<readonly TRowAction[]>;
	confirm: TConfirmedAction<void>;
	accessConfirm: TConfirmedAction<void>;
	deactivated: Accessor<boolean>;
};

export const useUserRowActions = (
	user: Accessor<TUser>,
	isSelf: Accessor<boolean>,
): TUserRowActions => {
	const navigate = useNavigate();
	const userDelete = useUserDelete();
	const confirm = useRowDeleteConfirm(
		() => void userDelete.mutate({ id: user().id }),
	);
	const userDeactivate = useUserDeactivate();
	const userReactivate = useUserReactivate();
	const deactivated = (): boolean => user().deactivatedAt !== null;
	const accessConfirm = useConfirmedAction<void>((): void =>
		deactivated()
			? void userReactivate.mutate({ id: user().id })
			: void userDeactivate.mutate({ id: user().id }),
	);

	return {
		confirm,
		accessConfirm,
		deactivated,
		actions: (): readonly TRowAction[] => [
			{
				id: ROW_ACTION.EDIT,
				label: USER_MESSAGE.ACTION_EDIT,
				icon: Pencil,
				permissions: USER_OPEN_PERMISSIONS,
				onSelect: (): void =>
					void navigate({
						to: "/users/$userId",
						params: { userId: user().id },
					}),
			},
			{
				id: deactivated() ? ROW_ACTION.REACTIVATE : ROW_ACTION.DEACTIVATE,
				label: deactivated()
					? USER_MESSAGE.ACTION_REACTIVATE
					: USER_MESSAGE.ACTION_DEACTIVATE,
				icon: deactivated() ? UserCheck : UserX,
				permissions: [PERMISSION.USER_UPDATE],
				available: !isSelf(),
				pending: userDeactivate.isPending || userReactivate.isPending,
				onSelect: (): void => accessConfirm.request(),
			},
			{
				id: ROW_ACTION.DELETE,
				label: APP_MESSAGE.DELETE,
				icon: Trash2,
				permissions: [PERMISSION.USER_DELETE],
				destructive: true,
				disabled: isSelf(),
				pending: userDelete.isPending,
				onSelect: (): void => confirm.request(),
			},
		],
	};
};

export const useUserRowOpen = (): Accessor<
	((user: TUser) => void) | undefined
> => {
	const navigate = useNavigate();
	const { canAll } = usePermissions();

	const open = (user: TUser): void =>
		void navigate({ to: "/users/$userId", params: { userId: user.id } });

	return (): ((user: TUser) => void) | undefined =>
		canAll(USER_OPEN_PERMISSIONS) ? open : undefined;
};
