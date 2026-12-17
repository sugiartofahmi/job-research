import type { JSX } from "@solidjs/web";
import type { Component } from "solid-js";
import { ROLE_MESSAGE } from "@app/messages";
import type { TRoleDto } from "@app/schemas";
import { DataTable } from "#/routes/_authenticated/_components/data-table.tsx";
import { RoleFilters } from "#/routes/_authenticated/roles/_components/role-filters.tsx";
import { useRoleRowOpen } from "#/routes/_authenticated/roles/_hooks/use-role-row-actions.ts";
import { useRoleTable } from "#/routes/_authenticated/roles/_hooks/use-role-table.tsx";

type TRoleListProps = {
	roles: readonly TRoleDto[];
};

export const RoleList: Component<TRoleListProps> = (props): JSX.Element => {
	const table = useRoleTable(() => props.roles);
	const openRow = useRoleRowOpen();

	return (
		<DataTable
			table={table}
			emptyMessage={ROLE_MESSAGE.EMPTY}
			toolbar={<RoleFilters />}
			onRowClick={openRow()}
		/>
	);
};
