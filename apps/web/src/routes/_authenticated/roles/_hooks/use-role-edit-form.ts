import { roleUpdateInputSchema, type TRoleDto } from "@app/schemas";
import { D } from "@mobily/ts-belt";
import { useNavigate } from "@tanstack/solid-router";
import type { Accessor } from "solid-js";
import { match, P } from "ts-pattern";
import type { z } from "zod";
import {
	type TConfirmedForm,
	useConfirmedForm,
} from "#/routes/_authenticated/_hooks/use-confirmed-form.ts";
import { useRoleUpdate } from "#/routes/_authenticated/roles/_hooks/use-roles.ts";

const roleEditFormSchema = roleUpdateInputSchema.omit({ key: true }).required();

type TRoleEditFormValues = z.input<typeof roleEditFormSchema>;

type TRoleEditForm = TConfirmedForm<TRoleEditFormValues> & {
	isPending: Accessor<boolean>;
};

const descriptionOf = (value: string | null): string | null =>
	match(value)
		.with(P.union("", P.nullish), (): null => null)
		.otherwise((text): string => text);

const valuesOf = (role: TRoleDto): TRoleEditFormValues => ({
	label: role.label,
	description: role.description ?? "",
	permissions: [...role.permissions],
});

export const useRoleEditForm = (role: Accessor<TRoleDto>): TRoleEditForm => {
	const navigate = useNavigate();
	const roleUpdate = useRoleUpdate(() => void navigate({ to: "/roles" }));

	const confirmed = useConfirmedForm<TRoleEditFormValues>({
		get defaultValues(): TRoleEditFormValues {
			return valuesOf(role());
		},
		schema: roleEditFormSchema,
		run: (value): void =>
			void roleUpdate.mutate(
				D.merge(value, {
					key: role().key,
					description: descriptionOf(value.description),
				}),
			),
	});

	return { ...confirmed, isPending: (): boolean => roleUpdate.isPending };
};
