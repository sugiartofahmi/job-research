import { roleCreateInputSchema } from "@app/schemas";
import { useNavigate } from "@tanstack/solid-router";
import { D } from "@mobily/ts-belt";
import type { Accessor } from "solid-js";
import { match } from "ts-pattern";
import type { z } from "zod";
import {
	type TConfirmedForm,
	useConfirmedForm,
} from "#/routes/_authenticated/_hooks/use-confirmed-form.ts";
import { useRoleCreate } from "#/routes/_authenticated/roles/_hooks/use-roles.ts";
import { roleKeyOf } from "#/routes/_authenticated/roles/_utils/role-key.ts";

type TRoleCreateFormValues = z.input<typeof roleCreateInputSchema>;

const DEFAULT_VALUES: TRoleCreateFormValues = {
	key: "",
	label: "",
	description: "",
	permissions: [],
};

const payloadBuild = (value: TRoleCreateFormValues): TRoleCreateFormValues =>
	match(value.description)
		.with("", () => D.deleteKey(value, "description"))
		.otherwise(() => value);

type TRoleCreateForm = TConfirmedForm<TRoleCreateFormValues> & {
	isPending: Accessor<boolean>;
	onLabelChange: (label: string) => void;
};

export const useRoleCreateForm = (): TRoleCreateForm => {
	const navigate = useNavigate();
	const roleCreate = useRoleCreate(() => void navigate({ to: "/roles" }));

	const confirmed = useConfirmedForm<TRoleCreateFormValues>({
		defaultValues: DEFAULT_VALUES,
		schema: roleCreateInputSchema,
		run: (value): void => void roleCreate.mutate(payloadBuild(value)),
	});

	const { form } = confirmed;

	const onLabelChange = (label: string): void => {
		form.setFieldValue("label", label);
		form.setFieldValue("key", roleKeyOf(label));
	};

	return {
		...confirmed,
		isPending: (): boolean => roleCreate.isPending,
		onLabelChange,
	};
};
