import type { JSX } from "@solidjs/web";
import type { Component } from "solid-js";
import { ROLE_MESSAGE } from "@app/messages";
import type { TRoleDto } from "@app/schemas";
import { RowActionsCell } from "#/routes/_authenticated/_components/row-actions-cell.tsx";
import { useRoleRowActions } from "#/routes/_authenticated/roles/_hooks/use-role-row-actions.ts";

type TRoleActionsCellProps = {
	role: TRoleDto;
};

export const RoleActionsCell: Component<TRoleActionsCellProps> = (
	props,
): JSX.Element => {
	const row = useRoleRowActions(() => props.role);

	return (
		<RowActionsCell
			actions={row.actions()}
			confirm={row.confirm}
			confirmTitle={ROLE_MESSAGE.DELETE_CONFIRM_TITLE}
			confirmDescription={ROLE_MESSAGE.DELETE_CONFIRM_DESCRIPTION}
		/>
	);
};
