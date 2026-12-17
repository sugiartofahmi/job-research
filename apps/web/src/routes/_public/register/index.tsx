import type { JSX } from "@solidjs/web";
import { type Component, Show } from "solid-js";
import { SIGN_UP_ENABLED } from "@app/schemas";
import { createFileRoute, redirect } from "@tanstack/solid-router";
import { match } from "ts-pattern";
import { AuthLayout } from "#/routes/_components/auth-layout.tsx";
import { CheckEmail } from "#/routes/_public/register/_components/check-email.tsx";
import { RegisterForm } from "#/routes/_public/register/_components/register-form.tsx";
import { useRegisterForm } from "#/routes/_public/register/_hooks/use-register-form.ts";

const RegisterPage: Component = (): JSX.Element => {
	const register = useRegisterForm();

	return (
		<AuthLayout>
			<Show
				when={register.sentTo()}
				fallback={<RegisterForm register={register} />}
			>
				{(email): JSX.Element => <CheckEmail email={email()} />}
			</Show>
		</AuthLayout>
	);
};

export const Route = createFileRoute("/_public/register/")({
	beforeLoad: (): void => {
		match(SIGN_UP_ENABLED)
			.with(false, () => {
				throw redirect({ to: "/login" });
			})
			.otherwise(() => undefined);
	},
	component: RegisterPage,
});
