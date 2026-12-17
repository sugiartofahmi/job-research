import { createMemo } from "solid-js";
import type { JSX } from "@solidjs/web";
import { PERMISSION_MESSAGE } from "@app/messages";
import { PERMISSION_LABEL } from "@app/messages";
import { ALL_PERMISSIONS, type TPermission } from "@app/permissions";
import type { TRoleDto } from "@app/schemas";
import { A } from "@mobily/ts-belt";
import {
	createColumnHelper,
	createTable,
	type DisplayColumnDef,
	type Table,
} from "@app/solid/table";
import { Check } from "@lucide/solid";
import { TABLE_FEATURES, type TTableFeatures } from "#/libs/table/features.ts";
import { useRoleList } from "#/routes/_authenticated/roles/_hooks/use-roles.ts";

type TPermissionRow = {
	permission: TPermission;
};

const helper = createColumnHelper<TTableFeatures, TPermissionRow>();

const ROWS: readonly TPermissionRow[] = A.map(
	ALL_PERMISSIONS,
	(permission) => ({ permission }),
);

const getRowId = (row: TPermissionRow): string => row.permission;

const PINNED_COLUMN_CLASS =
	"sticky left-0 z-10 min-w-64 bg-background shadow-[inset_-1px_0_0_var(--border)] [tr:hover>&]:bg-[color-mix(in_oklab,var(--muted)_50%,var(--background))]";

const ROLE_COLUMN_CLASS = "w-28 min-w-28 text-center";

const permissionColumn = helper.accessor("permission", {
	header: PERMISSION_MESSAGE.COLUMN_PERMISSION,
	meta: { class: PINNED_COLUMN_CLASS, headerClass: "bg-muted" },
	cell: (context): JSX.Element => (
		<span class="flex flex-col">
			<span class="font-medium whitespace-nowrap">
				{PERMISSION_LABEL[context.getValue()]}
			</span>
			<code class="text-xs text-muted-foreground">{context.getValue()}</code>
		</span>
	),
});

const roleColumn = (
	role: TRoleDto,
): DisplayColumnDef<TTableFeatures, TPermissionRow, unknown> =>
	helper.display({
		id: role.key,
		header: (): JSX.Element => (
			<span class="mx-auto block max-w-24 truncate" title={role.label}>
				{role.label}
			</span>
		),
		meta: { class: ROLE_COLUMN_CLASS, label: role.label },
		cell: (context): JSX.Element =>
			A.includes(role.permissions, context.row.original.permission) ? (
				<Check class="mx-auto size-4" aria-label={PERMISSION_MESSAGE.GRANTED} />
			) : (
				<span class="sr-only">{PERMISSION_MESSAGE.NOT_GRANTED}</span>
			),
	});

export const usePermissionTable = (): Table<TTableFeatures, TPermissionRow> => {
	const roles = useRoleList();
	const columns = createMemo(() =>
		helper.columns([permissionColumn, ...A.map(roles().items, roleColumn)]),
	);

	return createTable<TTableFeatures, TPermissionRow>({
		features: TABLE_FEATURES,
		enableSorting: false,
		get columns(): ReturnType<typeof columns> {
			return columns();
		},
		data: ROWS,
		getRowId,
	});
};
