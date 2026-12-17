import { ROLE } from "@app/permissions";
import { userInviteInputSchema } from "@app/schemas";
import { createForm } from "@app/solid/form";
import { useNavigate } from "@tanstack/solid-router";
import type { Accessor } from "solid-js";
import type { z } from "zod";
import { formSubmitHandler, type TFormHook } from "#/libs/forms/form-hook.ts";
import { useUserInvite } from "#/routes/_authenticated/users/_hooks/use-user-admin.ts";

type TUserInviteValues = z.input<typeof userInviteInputSchema>;

const DEFAULT_VALUES: TUserInviteValues = {
	name: "",
	email: "",
	role: ROLE.VIEWER,
};

export type TUserInviteForm = TFormHook<TUserInviteValues> & {
	isPending: Accessor<boolean>;
};

export const useUserInviteForm = (): TUserInviteForm => {
	const navigate = useNavigate();
	const userInvite = useUserInvite(() => void navigate({ to: "/users" }));

	const form = createForm<TUserInviteValues>(() => ({
		defaultValues: DEFAULT_VALUES,
		validators: {
			onBlur: userInviteInputSchema,
			onSubmit: userInviteInputSchema,
		},
		onSubmit: ({ value }): void => void userInvite.mutate(value),
	}));

	return {
		form,
		onSubmit: formSubmitHandler(form),
		isPending: (): boolean => userInvite.isPending,
	};
};
