import { AUTH_MESSAGE } from "@app/messages";
import { resetPasswordInputSchema } from "@app/schemas";
import { createForm } from "@app/solid/form";
import { useNavigate } from "@tanstack/solid-router";
import { toast } from "solid-sonner";
import { type Accessor, createSignal } from "solid-js";
import { match, P } from "ts-pattern";
import type { z } from "zod";
import {
	AUTH_ERROR_CODE,
	resetPasswordErrorMessage,
} from "#/libs/auth/auth-error.ts";
import { authClient } from "#/libs/auth/client.ts";
import { formSubmitHandler, type TFormHook } from "#/libs/forms/form-hook.ts";

type TResetValues = z.input<typeof resetPasswordInputSchema>;

const DEFAULT_VALUES: TResetValues = { password: "", confirmPassword: "" };

export type TResetTarget = {
	token: string;
	invite: boolean;
};

export type TResetPasswordForm = TFormHook<TResetValues> & {
	serverError: Accessor<string | null>;
	linkInvalid: Accessor<boolean>;
};

export const useResetPasswordForm = (
	target: Accessor<TResetTarget>,
): TResetPasswordForm => {
	const navigate = useNavigate();
	const [serverError, setServerError] = createSignal<string | null>(null);
	const [linkInvalid, setLinkInvalid] = createSignal(false);

	const form = createForm<TResetValues>(() => ({
		defaultValues: DEFAULT_VALUES,
		validators: {
			onBlur: resetPasswordInputSchema,
			onSubmit: resetPasswordInputSchema,
		},
		onSubmit: async ({ value }) => {
			setServerError(null);
			const { error } = await authClient.resetPassword({
				newPassword: value.password,
				token: target().token,
			});
			await match(error)
				.with(P.nullish, async (): Promise<void> => {
					toast.success(
						target().invite
							? AUTH_MESSAGE.INVITE_SET_DONE
							: AUTH_MESSAGE.RESET_DONE,
					);
					await navigate({ to: "/login" });
				})
				.with(
					{ code: AUTH_ERROR_CODE.INVALID_TOKEN },
					async (): Promise<void> => void setLinkInvalid(true),
				)
				.otherwise(
					async (found): Promise<void> =>
						void setServerError(resetPasswordErrorMessage(found)),
				);
		},
	}));

	return { form, serverError, linkInvalid, onSubmit: formSubmitHandler(form) };
};
