import { AUTH_MESSAGE } from "@app/messages";
import { forgotPasswordInputSchema } from "@app/schemas";
import { createForm } from "@app/solid/form";
import { type Accessor, createSignal } from "solid-js";
import { match, P } from "ts-pattern";
import type { z } from "zod";
import { AUTH_PATH, authCallbackUrl } from "#/libs/auth/auth-paths.ts";
import { authClient } from "#/libs/auth/client.ts";
import { formSubmitHandler, type TFormHook } from "#/libs/forms/form-hook.ts";

type TForgotValues = z.input<typeof forgotPasswordInputSchema>;

const DEFAULT_VALUES: TForgotValues = { email: "" };

export type TForgotPasswordForm = TFormHook<TForgotValues> & {
	serverError: Accessor<string | null>;
	sent: Accessor<boolean>;
};

export const useForgotPasswordForm = (): TForgotPasswordForm => {
	const [serverError, setServerError] = createSignal<string | null>(null);
	const [sent, setSent] = createSignal(false);

	const form = createForm<TForgotValues>(() => ({
		defaultValues: DEFAULT_VALUES,
		validators: {
			onBlur: forgotPasswordInputSchema,
			onSubmit: forgotPasswordInputSchema,
		},
		onSubmit: async ({ value }) => {
			setServerError(null);
			const { error } = await authClient.requestPasswordReset({
				email: value.email,
				redirectTo: authCallbackUrl(AUTH_PATH.RESET_PASSWORD),
			});
			match(error)
				.with(P.nullish, (): void => void setSent(true))
				.otherwise((): void => void setServerError(AUTH_MESSAGE.FORGOT_FAILED));
		},
	}));

	return { form, serverError, sent, onSubmit: formSubmitHandler(form) };
};
