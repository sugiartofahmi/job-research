import type { JSX } from "@solidjs/web";
import type { Component } from "solid-js";
import { loginSearchSchema } from "@app/schemas";
import { createFileRoute } from "@tanstack/solid-router";
import { AuthLayout } from "#/routes/_components/auth-layout.tsx";
import { LoginForm } from "#/routes/_public/login/_components/login-form.tsx";

const LoginPage: Component = (): JSX.Element => (
	<AuthLayout>
		<LoginForm />
	</AuthLayout>
);

export const Route = createFileRoute("/_public/login/")({
	validateSearch: loginSearchSchema,
	component: LoginPage,
});
