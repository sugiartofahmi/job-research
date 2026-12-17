import type { JSX } from "@solidjs/web";
import type { Component } from "solid-js";
import { Button } from "@app/components/ui/button";
import {
	Card,
	CardContent,
	CardFooter,
	CardHeader,
} from "@app/components/ui/card";
import { CardHeading } from "@app/components/ui/card-heading";
import { APP_MESSAGE, USER_MESSAGE } from "@app/messages";
import { Link } from "@tanstack/solid-router";
import { ConfirmDialog } from "#/routes/_authenticated/_components/confirm-dialog.tsx";
import { UserRoleField } from "#/routes/_authenticated/users/_components/user-role-field.tsx";
import { UserTextField } from "#/routes/_authenticated/users/_components/user-text-field.tsx";
import type { TRoleOption } from "#/routes/_authenticated/users/_hooks/use-role-options.ts";
import { useUserCreateForm } from "#/routes/_authenticated/users/_hooks/use-user-create-form.ts";

type TUserCreateFormProps = {
	roleOptions: readonly TRoleOption[];
};

export const UserCreateForm: Component<TUserCreateFormProps> = (
	props,
): JSX.Element => {
	const { form, onSubmit, confirm, isPending } = useUserCreateForm();

	return (
		<form onSubmit={onSubmit}>
			<Card>
				<CardHeader>
					<CardHeading info={USER_MESSAGE.CREATE_DETAILS_DESCRIPTION}>
						{USER_MESSAGE.DETAILS_TITLE}
					</CardHeading>
				</CardHeader>
				<CardContent class="grid gap-6 sm:grid-cols-2">
					<form.Field name="name">
						{(field): JSX.Element => (
							<UserTextField
								id={field().name}
								label={USER_MESSAGE.COLUMN_NAME}
								placeholder={USER_MESSAGE.NAME_PLACEHOLDER}
								value={field().state.value}
								errors={field().state.meta.errors}
								onBlur={() => field().handleBlur()}
								onChange={(next) => field().handleChange(next)}
							/>
						)}
					</form.Field>
					<form.Field name="email">
						{(field): JSX.Element => (
							<UserTextField
								id={field().name}
								type="email"
								label={USER_MESSAGE.COLUMN_EMAIL}
								placeholder={USER_MESSAGE.EMAIL_PLACEHOLDER}
								value={field().state.value}
								errors={field().state.meta.errors}
								onBlur={() => field().handleBlur()}
								onChange={(next) => field().handleChange(next)}
							/>
						)}
					</form.Field>
					<form.Field name="password">
						{(field): JSX.Element => (
							<UserTextField
								id={field().name}
								type="password"
								autocomplete="new-password"
								label={USER_MESSAGE.COLUMN_PASSWORD}
								placeholder={USER_MESSAGE.PASSWORD_PLACEHOLDER}
								value={field().state.value}
								errors={field().state.meta.errors}
								onBlur={() => field().handleBlur()}
								onChange={(next) => field().handleChange(next)}
							/>
						)}
					</form.Field>
					<form.Field name="role">
						{(field): JSX.Element => (
							<UserRoleField
								id={field().name}
								value={field().state.value}
								roleOptions={props.roleOptions}
								errors={field().state.meta.errors}
								onBlur={() => field().handleBlur()}
								onChange={(next) => field().handleChange(next)}
							/>
						)}
					</form.Field>
				</CardContent>
				<CardFooter class="justify-end gap-2 border-t pt-6">
					<Button as={Link} to="/users" variant="outline">
						{APP_MESSAGE.CANCEL}
					</Button>
					<Button type="submit" pending={isPending()}>
						{isPending() ? USER_MESSAGE.CREATING : USER_MESSAGE.CREATE_ACTION}
					</Button>
				</CardFooter>
			</Card>
			<ConfirmDialog
				open={confirm.open()}
				title={USER_MESSAGE.CREATE_CONFIRM_TITLE}
				description={USER_MESSAGE.CREATE_CONFIRM_DESCRIPTION}
				onOpenChange={confirm.onOpenChange}
				onConfirm={confirm.onConfirm}
			/>
		</form>
	);
};
