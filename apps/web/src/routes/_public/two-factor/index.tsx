import type { JSX } from "@solidjs/web";
import type { Component } from "solid-js";
import { twoFactorSearchSchema } from "@app/schemas";
import { createFileRoute } from "@tanstack/solid-router";
import { AuthLayout } from "#/routes/_components/auth-layout.tsx";
import { TwoFactorForm } from "#/routes/_public/two-factor/_components/two-factor-form.tsx";

const TwoFactorPage: Component = (): JSX.Element => (
	<AuthLayout>
		<TwoFactorForm />
	</AuthLayout>
);

export const Route = createFileRoute("/_public/two-factor/")({
	validateSearch: twoFactorSearchSchema,
	component: TwoFactorPage,
});
