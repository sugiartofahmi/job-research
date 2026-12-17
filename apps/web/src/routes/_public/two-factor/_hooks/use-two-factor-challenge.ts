import { twoFactorCodeInputSchema } from "@app/schemas";
import { createForm } from "@app/solid/form";
import { getRouteApi, useNavigate } from "@tanstack/solid-router";
import { type Accessor, createSignal } from "solid-js";
import { match, P } from "ts-pattern";
import type { z } from "zod";
import {
	type TAuthError,
	twoFactorErrorMessage,
} from "#/libs/auth/auth-error.ts";
import { authClient } from "#/libs/auth/client.ts";
import { returnToResolve } from "#/libs/auth/return-to.ts";
import { sessionRefresh } from "#/libs/auth/session.ts";
import { formSubmitHandler, type TFormHook } from "#/libs/forms/form-hook.ts";

const challengeRouteApi = getRouteApi("/_public/two-factor/");

type TChallengeValues = z.input<typeof twoFactorCodeInputSchema>;

const DEFAULT_VALUES: TChallengeValues = { code: "", trustDevice: false };

export type TTwoFactorChallenge = TFormHook<TChallengeValues> & {
	serverError: Accessor<string | null>;
	usesBackupCode: Accessor<boolean>;
	toggleMethod: () => void;
};

type TVerifyResult = { error: TAuthError | null };

const verify = (
	usesBackupCode: boolean,
	value: TChallengeValues,
): Promise<TVerifyResult> =>
	usesBackupCode
		? authClient.twoFactor.verifyBackupCode({
				code: value.code.trim(),
				trustDevice: value.trustDevice,
			})
		: authClient.twoFactor.verifyTotp({
				code: value.code.trim(),
				trustDevice: value.trustDevice,
			});

export const useTwoFactorChallenge = (): TTwoFactorChallenge => {
	const navigate = useNavigate();
	const search = challengeRouteApi.useSearch();
	const [serverError, setServerError] = createSignal<string | null>(null);
	const [usesBackupCode, setUsesBackupCode] = createSignal(false);

	const form = createForm<TChallengeValues>(() => ({
		defaultValues: DEFAULT_VALUES,
		validators: {
			onBlur: twoFactorCodeInputSchema,
			onSubmit: twoFactorCodeInputSchema,
		},
		onSubmit: async ({ value }) => {
			const { redirect } = search();
			setServerError(null);
			const { error } = await verify(usesBackupCode(), value);
			await match(error)
				.with(P.nullish, async (): Promise<void> => {
					await sessionRefresh();
					await navigate({ href: returnToResolve(redirect) });
				})
				.otherwise(
					async (found): Promise<void> =>
						void setServerError(twoFactorErrorMessage(found)),
				);
		},
	}));

	return {
		form,
		onSubmit: formSubmitHandler(form),
		serverError,
		usesBackupCode,
		toggleMethod: (): void => {
			setServerError(null);
			form.setFieldValue("code", "");
			setUsesBackupCode((current) => !current);
		},
	};
};
