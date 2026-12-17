import { A } from "@mobily/ts-belt";
import { type Accessor, createMemo } from "solid-js";
import { useRoleList } from "#/routes/_authenticated/roles/_hooks/use-roles.ts";

export type TRoleOption = {
	value: string;
	label: string;
};

export const useRoleOptions = (): Accessor<readonly TRoleOption[]> => {
	const roles = useRoleList();

	return createMemo((): readonly TRoleOption[] =>
		A.map(roles().items, (role) => ({ value: role.key, label: role.label })),
	);
};
