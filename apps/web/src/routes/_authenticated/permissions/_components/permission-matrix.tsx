import type { JSX } from "@solidjs/web";
import type { Component } from "solid-js";
import { PERMISSION_MESSAGE } from "@app/messages";
import { DataTable } from "#/routes/_authenticated/_components/data-table.tsx";
import { usePermissionTable } from "#/routes/_authenticated/permissions/_hooks/use-permission-table.tsx";

export const PermissionMatrix: Component = (): JSX.Element => {
	const table = usePermissionTable();

	return <DataTable table={table} emptyMessage={PERMISSION_MESSAGE.EMPTY} />;
};
