import type { Accessor } from "solid-js";
import type { JSX } from "@solidjs/web";
import { Badge } from "@app/components/ui/badge";
import { orDash } from "@app/format";
import { ROLE_MESSAGE } from "@app/messages";
import type { TRoleDto } from "@app/schemas";
import { A } from "@mobily/ts-belt";
import { createColumnHelper, createTable, type Table } from "@app/solid/table";
import { TABLE_FEATURES, type TTableFeatures } from "#/libs/table/features.ts";
import { RoleActionsCell } from "#/routes/_authenticated/roles/_components/role-actions-cell.tsx";

const helper = createColumnHelper<TTableFeatures, TRoleDto>();

const getRowId = (role: TRoleDto): string => role.key;

const columns = helper.columns([
	helper.accessor("label", {
		header: ROLE_MESSAGE.COLUMN_ROLE,
		cell: (context): JSX.Element => (
			<span class="flex items-center gap-2 font-medium">
				{context.getValue()}
				{context.row.original.fixed && (
					<Badge variant="outline">{ROLE_MESSAGE.FIXED_BADGE}</Badge>
				)}
			</span>
		),
	}),
	helper.accessor("key", {
		header: ROLE_MESSAGE.COLUMN_KEY,
		cell: (context): JSX.Element => (
			<code class="text-xs">{context.getValue()}</code>
		),
	}),
	helper.accessor("description", {
		header: ROLE_MESSAGE.COLUMN_DESCRIPTION,
		meta: { class: "text-muted-foreground" },
		cell: (context): string => orDash(context.getValue()),
	}),
	helper.accessor("permissions", {
		header: ROLE_MESSAGE.COLUMN_PERMISSIONS,
		meta: { class: "text-right" },
		cell: (context): number => A.length(context.getValue()),
	}),
	helper.accessor("memberCount", {
		header: ROLE_MESSAGE.COLUMN_MEMBERS,
		meta: { class: "text-right" },
	}),
	helper.display({
		id: "actions",
		header: ROLE_MESSAGE.COLUMN_ACTIONS,
		enableHiding: false,
		meta: { class: "text-right" },
		cell: (context): JSX.Element => (
			<RoleActionsCell role={context.row.original} />
		),
	}),
]);

export const useRoleTable = (
	roles: Accessor<readonly TRoleDto[]>,
): Table<TTableFeatures, TRoleDto> =>
	createTable<TTableFeatures, TRoleDto>({
		features: TABLE_FEATURES,
		enableSorting: false,
		columns,
		get data(): readonly TRoleDto[] {
			return roles();
		},
		getRowId,
	});
