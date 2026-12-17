import type { JSX } from "@solidjs/web";
import type { Component } from "solid-js";
import { Stagger, StaggerItem } from "@app/components/motion/stagger";
import { FieldError } from "@app/components/ui/field-error";
import { AUTH_MESSAGE } from "@app/messages";
import { serverIssues } from "#/libs/forms/server-issue.ts";
import { AuthField } from "#/routes/_components/auth-field.tsx";
import { AuthHeading } from "#/routes/_components/auth-heading.tsx";
import { AuthSubmit } from "#/routes/_components/auth-submit.tsx";
import type { TResetPasswordForm } from "#/routes/_public/reset-password/_hooks/use-reset-password-form.ts";

type TResetPasswordFormProps = {
	reset: TResetPasswordForm;
	invite: boolean;
};

export const ResetPasswordForm: Component<TResetPasswordFormProps> = (
	props,
): JSX.Element => {
	const { form, serverError, onSubmit } = props.reset;

	return (
		<form onSubmit={onSubmit} novalidate>
			<Stagger class="flex flex-col gap-6">
				<StaggerItem>
					<AuthHeading
						title={
							props.invite
								? AUTH_MESSAGE.INVITE_SET_TITLE
								: AUTH_MESSAGE.RESET_TITLE
						}
						description={
							props.invite
								? AUTH_MESSAGE.INVITE_SET_DESCRIPTION
								: AUTH_MESSAGE.RESET_DESCRIPTION
						}
					/>
				</StaggerItem>
				<div class="grid gap-5">
					<StaggerItem>
						<form.Field name="password">
							{(field): JSX.Element => (
								<AuthField
									id={field().name}
									label={AUTH_MESSAGE.FIELD_NEW_PASSWORD}
									type="password"
									autocomplete="new-password"
									placeholder={AUTH_MESSAGE.NEW_PASSWORD_PLACEHOLDER}
									hint={AUTH_MESSAGE.PASSWORD_RULE_HINT}
									value={field().state.value}
									errorMap={field().state.meta.errorMap}
									onBlur={() => field().handleBlur()}
									onChange={(next) => field().handleChange(next)}
								/>
							)}
						</form.Field>
					</StaggerItem>
					<StaggerItem>
						<form.Field name="confirmPassword">
							{(field): JSX.Element => (
								<AuthField
									id={field().name}
									label={AUTH_MESSAGE.FIELD_CONFIRM_PASSWORD}
									type="password"
									autocomplete="new-password"
									placeholder={AUTH_MESSAGE.CONFIRM_PASSWORD_PLACEHOLDER}
									value={field().state.value}
									errorMap={field().state.meta.errorMap}
									onBlur={() => field().handleBlur()}
									onChange={(next) => field().handleChange(next)}
								/>
							)}
						</form.Field>
					</StaggerItem>
					<FieldError errors={serverIssues(serverError())} />
					<StaggerItem>
						<form.Subscribe selector={(state) => state.isSubmitting}>
							{(isSubmitting): JSX.Element => (
								<AuthSubmit
									pending={isSubmitting()}
									label={
										props.invite
											? AUTH_MESSAGE.INVITE_SET_ACTION
											: AUTH_MESSAGE.PASSWORD_UPDATE
									}
									pendingLabel={AUTH_MESSAGE.PASSWORD_UPDATING}
								/>
							)}
						</form.Subscribe>
					</StaggerItem>
				</div>
			</Stagger>
		</form>
	);
};
