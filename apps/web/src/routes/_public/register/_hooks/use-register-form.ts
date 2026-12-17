import { signUpInputSchema } from "@app/schemas";
import { createForm } from "@app/solid/form";
import { type Accessor, createSignal } from "solid-js";
import { match, P } from "ts-pattern";
import type { z } from "zod";
import { signUpErrorMessage } from "#/libs/auth/auth-error.ts";
import { AUTH_PATH, authCallbackUrl } from "#/libs/auth/auth-paths.ts";
import { authClient } from "#/libs/auth/client.ts";
import { formSubmitHandler, type TFormHook } from "#/libs/forms/form-hook.ts";

type TRegisterValues = z.input<typeof signUpInputSchema>;

const DEFAULT_VALUES: TRegisterValues = {
	name: "",
	email: "",
	password: "",
	confirmPassword: "",
};

export type TRegisterForm = TFormHook<TRegisterValues> & {
	serverError: Accessor<string | null>;
	sentTo: Accessor<string | null>;
};

export const useRegisterForm = (): TRegisterForm => {
	const [serverError, setServerError] = createSignal<string | null>(null);
	const [sentTo, setSentTo] = createSignal<string | null>(null);

	const form = createForm<TRegisterValues>(() => ({
		defaultValues: DEFAULT_VALUES,
		validators: { onBlur: signUpInputSchema, onSubmit: signUpInputSchema },
		onSubmit: async ({ value }) => {
			setServerError(null);
			const { error } = await authClient.signUp.email({
				name: value.name.trim(),
				email: value.email,
				password: value.password,
				callbackURL: authCallbackUrl(AUTH_PATH.VERIFY_EMAIL),
			});
			match(error)
				.with(P.nullish, (): void => void setSentTo(value.email))
				.otherwise(
					(found): void => void setServerError(signUpErrorMessage(found)),
				);
		},
	}));

	return { form, serverError, sentTo, onSubmit: formSubmitHandler(form) };
};
