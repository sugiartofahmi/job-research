import { usePermissions } from "@app/components/guard/use-permissions";
import { APP_MESSAGE, ROLE_MESSAGE } from "@app/messages";
import { PERMISSION } from "@app/permissions";
import type { TRoleDto } from "@app/schemas";
import { useNavigate } from "@tanstack/solid-router";
import { Eye, Pencil, Trash2 } from "@lucide/solid";
import type { Accessor } from "solid-js";
import {
	ROW_ACTION,
	type TRowAction,
} from "#/routes/_authenticated/_constants/row-action.ts";
import type { TConfirmedAction } from "#/routes/_authenticated/_hooks/use-confirmed-action.ts";
import { useRowDeleteConfirm } from "#/routes/_authenticated/_hooks/use-row-delete-confirm.ts";
import { useRoleDelete } from "#/routes/_authenticated/roles/_hooks/use-roles.ts";
import { roleDeletable } from "#/routes/_authenticated/roles/_utils/role-deletable.ts";

const ROLE_OPEN_PERMISSIONS = [PERMISSION.ROLE_READ];

export type TRoleRowActions = {
	actions: Accessor<readonly TRowAction[]>;
	confirm: TConfirmedAction<void>;
};

export const useRoleRowActions = (
	role: Accessor<TRoleDto>,
): TRoleRowActions => {
	const navigate = useNavigate();
	const roleDelete = useRoleDelete();
	const confirm = useRowDeleteConfirm(
		() => void roleDelete.mutate({ key: role().key }),
	);

	return {
		confirm,
		actions: (): readonly TRowAction[] => [
			{
				id: ROW_ACTION.VIEW,
				label: ROLE_MESSAGE.ACTION_VIEW,
				icon: Eye,
				permissions: ROLE_OPEN_PERMISSIONS,
				onSelect: (): void =>
					void navigate({ to: "/roles/$key", params: { key: role().key } }),
			},
			{
				id: ROW_ACTION.EDIT,
				label: ROLE_MESSAGE.ACTION_EDIT,
				icon: Pencil,
				permissions: [PERMISSION.ROLE_UPDATE],
				available: !role().fixed,
				onSelect: (): void =>
					void navigate({
						to: "/roles/$key/edit",
						params: { key: role().key },
					}),
			},
			{
				id: ROW_ACTION.DELETE,
				label: APP_MESSAGE.DELETE,
				icon: Trash2,
				permissions: [PERMISSION.ROLE_DELETE],
				available: roleDeletable(role()),
				destructive: true,
				pending: roleDelete.isPending,
				onSelect: (): void => confirm.request(),
			},
		],
	};
};

export const useRoleRowOpen = (): Accessor<
	((role: TRoleDto) => void) | undefined
> => {
	const navigate = useNavigate();
	const { canAll } = usePermissions();

	const open = (role: TRoleDto): void =>
		void navigate({ to: "/roles/$key", params: { key: role.key } });

	return (): ((role: TRoleDto) => void) | undefined =>
		canAll(ROLE_OPEN_PERMISSIONS) ? open : undefined;
};
