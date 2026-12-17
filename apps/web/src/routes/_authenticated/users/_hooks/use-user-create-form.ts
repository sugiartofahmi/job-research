import { ROLE } from "@app/permissions";
import { userCreateInputSchema } from "@app/schemas";
import { useNavigate } from "@tanstack/solid-router";
import type { Accessor } from "solid-js";
import type { z } from "zod";
import {
	type TConfirmedForm,
	useConfirmedForm,
} from "#/routes/_authenticated/_hooks/use-confirmed-form.ts";
import { useUserCreate } from "#/routes/_authenticated/users/_hooks/use-users.ts";

type TUserCreateFormValues = z.input<typeof userCreateInputSchema>;

const DEFAULT_VALUES: TUserCreateFormValues = {
	name: "",
	email: "",
	password: "",
	role: ROLE.VIEWER,
};

type TUserCreateForm = TConfirmedForm<TUserCreateFormValues> & {
	isPending: Accessor<boolean>;
};

export const useUserCreateForm = (): TUserCreateForm => {
	const navigate = useNavigate();
	const userCreate = useUserCreate(() => void navigate({ to: "/users" }));

	const confirmed = useConfirmedForm<TUserCreateFormValues>({
		defaultValues: DEFAULT_VALUES,
		schema: userCreateInputSchema,
		run: (value): void => void userCreate.mutate(value),
	});

	return { ...confirmed, isPending: (): boolean => userCreate.isPending };
};
