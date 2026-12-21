import { AUTH_MESSAGE } from "@app/messages";
import { authProfileUpdateInputSchema } from "@app/schemas";
import { createForm } from "@app/solid/form";
import { toast } from "solid-sonner";
import { match, P } from "ts-pattern";
import type { z } from "zod";
import { authClient } from "#/libs/auth/client.ts";
import { sessionRefresh } from "#/libs/auth/session.ts";
import { useSession } from "#/libs/auth/use-session.ts";
import { formSubmitHandler, type TFormHook } from "#/libs/forms/form-hook.ts";

type TProfileValues = z.input<typeof authProfileUpdateInputSchema>;

export const useProfileForm = (): TFormHook<TProfileValues> => {
	const session = useSession();

	const form = createForm<TProfileValues>(() => ({
		defaultValues: { name: session()?.user.name ?? "" },
		validators: {
			onBlur: authProfileUpdateInputSchema,
			onSubmit: authProfileUpdateInputSchema,
		},
		onSubmit: async ({ value, formApi }) => {
			const { error } = await authClient.updateUser({
				name: value.name.trim(),
			});
			await match(error)
				.with(P.nullish, async (): Promise<void> => {
					await sessionRefresh();
					formApi.reset({ name: value.name.trim() });
					toast.success(AUTH_MESSAGE.PROFILE_SAVED);
				})
				.otherwise(async (): Promise<void> => {
					toast.error(AUTH_MESSAGE.PROFILE_SAVE_FAILED);
				});
		},
	}));

	return { form, onSubmit: formSubmitHandler(form) };
};
