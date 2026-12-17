import type { JSX } from "@solidjs/web";
import type { Component } from "solid-js";
import type { TUser } from "@app/schemas";
import { A } from "@mobily/ts-belt";
import type { TRoleOption } from "#/routes/_authenticated/users/_hooks/use-role-options.ts";

const roleLabelOf = (options: readonly TRoleOption[], value: string): string =>
	A.find(options, (option) => option.value === value)?.label ?? value;

type TUserRoleCellProps = {
	user: TUser;
	roleOptions: readonly TRoleOption[];
};

export const UserRoleCell: Component<TUserRoleCellProps> = (
	props,
): JSX.Element => (
	<span class="text-sm">{roleLabelOf(props.roleOptions, props.user.role)}</span>
);
