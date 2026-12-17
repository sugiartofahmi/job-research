import { type TUser, userPasswordResetInputSchema } from "@app/schemas";
import type { Accessor } from "solid-js";
import type { z } from "zod";
import {
	type TConfirmedForm,
	useConfirmedForm,
} from "#/routes/_authenticated/_hooks/use-confirmed-form.ts";
import { useUserPasswordReset } from "#/routes/_authenticated/users/_hooks/use-users.ts";

const userPasswordResetFormSchema = userPasswordResetInputSchema.pick({
	password: true,
});

type TUserPasswordResetFormValues = z.input<typeof userPasswordResetFormSchema>;

const DEFAULT_VALUES: TUserPasswordResetFormValues = { password: "" };

type TUserPasswordResetForm = TConfirmedForm<TUserPasswordResetFormValues> & {
	isPending: Accessor<boolean>;
};

export const useUserPasswordResetForm = (
	user: Accessor<TUser>,
): TUserPasswordResetForm => {
	const passwordReset = useUserPasswordReset(() => confirmed.form.reset());

	const confirmed: TConfirmedForm<TUserPasswordResetFormValues> =
		useConfirmedForm<TUserPasswordResetFormValues>({
			defaultValues: DEFAULT_VALUES,
			schema: userPasswordResetFormSchema,
			run: (value): void =>
				void passwordReset.mutate({
					id: user().id,
					password: value.password,
				}),
		});

	return { ...confirmed, isPending: (): boolean => passwordReset.isPending };
};
