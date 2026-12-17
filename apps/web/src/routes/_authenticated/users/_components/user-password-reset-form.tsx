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
import { USER_MESSAGE } from "@app/messages";
import type { TUser } from "@app/schemas";
import { ConfirmDialog } from "#/routes/_authenticated/_components/confirm-dialog.tsx";
import { UserTextField } from "#/routes/_authenticated/users/_components/user-text-field.tsx";
import { useUserPasswordResetForm } from "#/routes/_authenticated/users/_hooks/use-user-password-reset-form.ts";

type TUserPasswordResetFormProps = {
	user: TUser;
};

export const UserPasswordResetForm: Component<TUserPasswordResetFormProps> = (
	props,
): JSX.Element => {
	const { form, onSubmit, confirm, isPending } = useUserPasswordResetForm(
		() => props.user,
	);

	return (
		<form onSubmit={onSubmit}>
			<Card>
				<CardHeader>
					<CardHeading info={USER_MESSAGE.PASSWORD_DESCRIPTION}>
						{USER_MESSAGE.PASSWORD_TITLE}
					</CardHeading>
				</CardHeader>
				<CardContent class="grid gap-6 sm:grid-cols-2">
					<form.Field name="password">
						{(field): JSX.Element => (
							<UserTextField
								id="reset-password"
								type="password"
								autocomplete="new-password"
								label={USER_MESSAGE.NEW_PASSWORD}
								placeholder={USER_MESSAGE.NEW_PASSWORD_PLACEHOLDER}
								value={field().state.value}
								errors={field().state.meta.errors}
								onBlur={() => field().handleBlur()}
								onChange={(next) => field().handleChange(next)}
							/>
						)}
					</form.Field>
				</CardContent>
				<CardFooter class="justify-end border-t pt-6">
					<Button type="submit" variant="outline" pending={isPending()}>
						{isPending() ? USER_MESSAGE.RESETTING : USER_MESSAGE.RESET_ACTION}
					</Button>
				</CardFooter>
			</Card>
			<ConfirmDialog
				open={confirm.open()}
				title={USER_MESSAGE.PASSWORD_RESET_CONFIRM_TITLE}
				description={USER_MESSAGE.PASSWORD_RESET_CONFIRM_DESCRIPTION}
				onOpenChange={confirm.onOpenChange}
				onConfirm={confirm.onConfirm}
			/>
		</form>
	);
};
