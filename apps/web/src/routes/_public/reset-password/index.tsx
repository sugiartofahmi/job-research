import type { JSX } from "@solidjs/web";
import type { Component } from "solid-js";
import { resetPasswordSearchSchema } from "@app/schemas";
import { createFileRoute } from "@tanstack/solid-router";
import { match, P } from "ts-pattern";
import { AuthLayout } from "#/routes/_components/auth-layout.tsx";
import { ResetLinkInvalid } from "#/routes/_public/reset-password/_components/reset-link-invalid.tsx";
import { ResetPasswordPanel } from "#/routes/_public/reset-password/_components/reset-password-panel.tsx";

const ResetPasswordPage: Component = (): JSX.Element => {
	const search = Route.useSearch();

	return (
		<AuthLayout>
			{match(search())
				.with({ error: P.string }, () => <ResetLinkInvalid />)
				.with({ token: P.string }, (found) => (
					<ResetPasswordPanel
						token={found.token}
						invite={found.invite === true}
					/>
				))
				.otherwise(() => (
					<ResetLinkInvalid />
				))}
		</AuthLayout>
	);
};

export const Route = createFileRoute("/_public/reset-password/")({
	validateSearch: resetPasswordSearchSchema,
	component: ResetPasswordPage,
});
