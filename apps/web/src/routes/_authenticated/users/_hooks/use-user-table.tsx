import type { JSX } from "@solidjs/web";
import { formatDateTime } from "@app/format";
import { USER_MESSAGE } from "@app/messages";
import {
	USER_SORT,
	type TSortDirection,
	type TUser,
	type TUserList,
	type TUserSort,
} from "@app/schemas";
import { createColumnHelper, type Table } from "@app/solid/table";
import type { TTableFeatures } from "#/libs/table/features.ts";
import type { TListChange } from "#/libs/table/list-patch.ts";
import { useServerTable } from "#/routes/_authenticated/_hooks/use-server-table.ts";
import { UserActionsCell } from "#/routes/_authenticated/users/_components/user-actions-cell.tsx";
import { UserStatusBadge } from "#/routes/_authenticated/users/_components/user-status-badge.tsx";
import { userStatusOf } from "#/routes/_authenticated/users/_utils/user-status.ts";
import { UserRoleCell } from "#/routes/_authenticated/users/_components/user-role-cell.tsx";
import type { TRoleOption } from "#/routes/_authenticated/users/_hooks/use-role-options.ts";
import { useIsSelf } from "#/routes/_authenticated/users/_hooks/use-users.ts";

const helper = createColumnHelper<TTableFeatures, TUser>();

const getRowId = (user: TUser): string => user.id;

const SORT_KEYS: readonly TUserSort[] = [
	USER_SORT.NAME,
	USER_SORT.EMAIL,
	USER_SORT.ROLE,
	USER_SORT.CREATED_AT,
];

export type TUserTableInput = {
	list: TUserList;
	roleOptions: readonly TRoleOption[];
	sortBy: TUserSort;
	sortDir: TSortDirection;
	onChange: TListChange<TUserSort>;
};

export const useUserTable = (
	input: TUserTableInput,
): Table<TTableFeatures, TUser> => {
	const isSelf = useIsSelf();

	const columns = helper.columns([
		helper.accessor("name", {
			header: USER_MESSAGE.COLUMN_NAME,
			meta: { class: "font-medium" },
		}),
		helper.accessor("email", {
			header: USER_MESSAGE.COLUMN_EMAIL,
			meta: { class: "text-muted-foreground" },
		}),
		helper.accessor("role", {
			header: USER_MESSAGE.COLUMN_ROLE,
			cell: (context): JSX.Element => (
				<UserRoleCell
					user={context.row.original}
					roleOptions={input.roleOptions}
				/>
			),
		}),
		helper.display({
			id: "status",
			header: USER_MESSAGE.COLUMN_STATUS,
			cell: (context): JSX.Element => (
				<UserStatusBadge status={userStatusOf(context.row.original)} />
			),
		}),
		helper.accessor("createdAt", {
			header: USER_MESSAGE.COLUMN_CREATED,
			meta: { class: "text-muted-foreground" },
			cell: (context): string => formatDateTime(context.getValue()),
		}),
		helper.display({
			id: "actions",
			header: USER_MESSAGE.COLUMN_ACTIONS,
			enableHiding: false,
			meta: { class: "text-right" },
			cell: (context): JSX.Element => (
				<UserActionsCell
					user={context.row.original}
					isSelf={isSelf(context.row.original.id)}
				/>
			),
		}),
	]);

	return useServerTable<TUser, TUserSort>({
		columns,
		get data(): readonly TUser[] {
			return input.list.items;
		},
		getRowId,
		get total(): number {
			return input.list.total;
		},
		get page(): number {
			return input.list.page;
		},
		get pageSize(): number {
			return input.list.pageSize;
		},
		get sortBy(): TUserSort {
			return input.sortBy;
		},
		get sortDir(): TSortDirection {
			return input.sortDir;
		},
		sortKeys: SORT_KEYS,
		onChange: (patch): void => input.onChange(patch),
	});
};
