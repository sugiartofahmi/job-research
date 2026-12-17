import type { JSX } from "@solidjs/web";
import { type Component, Show } from "solid-js";
import { ResetLinkInvalid } from "#/routes/_public/reset-password/_components/reset-link-invalid.tsx";
import { ResetPasswordForm } from "#/routes/_public/reset-password/_components/reset-password-form.tsx";
import { useResetPasswordForm } from "#/routes/_public/reset-password/_hooks/use-reset-password-form.ts";

type TResetPasswordPanelProps = {
	token: string;
	invite: boolean;
};

export const ResetPasswordPanel: Component<TResetPasswordPanelProps> = (
	props,
): JSX.Element => {
	const reset = useResetPasswordForm(() => ({
		token: props.token,
		invite: props.invite,
	}));

	return (
		<Show
			when={reset.linkInvalid()}
			fallback={<ResetPasswordForm reset={reset} invite={props.invite} />}
		>
			<ResetLinkInvalid />
		</Show>
	);
};
