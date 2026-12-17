import { AUTH_MESSAGE } from "@app/messages";
import { loginInputSchema, type TLoginInput } from "@app/schemas";
import { createForm } from "@app/solid/form";
import { getRouteApi, useNavigate } from "@tanstack/solid-router";
import { useSelector } from "@tanstack/solid-store";
import type { Accessor } from "solid-js";
import { match, P } from "ts-pattern";
import { signInErrorMessage } from "#/libs/auth/auth-error.ts";
import { isTwoFactorPending } from "#/libs/auth/two-factor.ts";
import { verificationResendIfNeeded } from "#/libs/auth/verification-resend.ts";
import { formSubmitHandler, type TFormHook } from "#/libs/forms/form-hook.ts";
import { authClient } from "#/libs/auth/client.ts";
import { returnToResolve } from "#/libs/auth/return-to.ts";
import { SESSION_REACH } from "#/libs/auth/session-reach.ts";
import { sessionRefresh } from "#/libs/auth/session.ts";
import { loginError } from "#/routes/_public/login/_stores/login-error-store.ts";

const DEFAULT_VALUES: TLoginInput = { email: "", password: "" };

const loginRouteApi = getRouteApi("/_public/login/");

type TLoginForm = TFormHook<TLoginInput> & {
	serverError: Accessor<string | null>;
};

export const useLoginForm = (): TLoginForm => {
	const navigate = useNavigate();
	const search = loginRouteApi.useSearch();
	const serverError = useSelector(loginError.store);

	const form = createForm<TLoginInput>(() => ({
		defaultValues: DEFAULT_VALUES,
		validators: {
			onBlur: loginInputSchema,
			onSubmit: loginInputSchema,
		},
		onSubmit: async ({ value }) => {
			const { redirect } = search();
			loginError.clear();
			const { data, error: signInError } = await authClient.signIn.email(value);

			await match({ error: signInError, pending: isTwoFactorPending(data) })
				.with({ error: P.nullish, pending: true }, async () => {
					await navigate({ to: "/two-factor", search: { redirect } });
				})
				.with({ error: P.nullish }, async () => {
					const resolution = await sessionRefresh();

					await match(resolution)
						.with({ reach: SESSION_REACH.UNREACHABLE }, async () => {
							loginError.set(AUTH_MESSAGE.SESSION_UNREACHABLE);
						})
						.with({ session: P.nullish }, async () => {
							loginError.set(AUTH_MESSAGE.SESSION_UNVERIFIED);
						})
						.otherwise(async () => {
							await navigate({ href: returnToResolve(redirect) });
						});
				})
				.otherwise(async ({ error: found }) => {
					await verificationResendIfNeeded(found ?? {}, value.email);
					loginError.set(signInErrorMessage(found ?? {}));
				});
		},
	}));

	return { form, serverError, onSubmit: formSubmitHandler(form) };
};
