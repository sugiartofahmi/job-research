import type { JSX } from "@solidjs/web";
import type { Component } from "solid-js";
import { createFileRoute } from "@tanstack/solid-router";
import { AuthLayout } from "#/routes/_components/auth-layout.tsx";
import { ForgotPasswordForm } from "#/routes/_public/forgot-password/_components/forgot-password-form.tsx";

const ForgotPasswordPage: Component = (): JSX.Element => (
	<AuthLayout>
		<ForgotPasswordForm />
	</AuthLayout>
);

export const Route = createFileRoute("/_public/forgot-password/")({
	component: ForgotPasswordPage,
});
