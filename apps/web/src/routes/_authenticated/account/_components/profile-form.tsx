import type { JSX } from "@solidjs/web";
import type { Component } from "solid-js";
import { Button } from "@app/components/ui/button";
import { Card, CardContent, CardHeader } from "@app/components/ui/card";
import { CardHeading } from "@app/components/ui/card-heading";
import { Field } from "@app/components/ui/field";
import { Input } from "@app/components/ui/input";
import { AUTH_MESSAGE } from "@app/messages";
import { useProfileForm } from "#/routes/_authenticated/account/_hooks/use-profile-form.ts";

const PROFILE_NAME_ID = "profile-name";

export const ProfileForm: Component = (): JSX.Element => {
	const { form, onSubmit } = useProfileForm();
	const isSubmitting = form.useSelector((state) => state.isSubmitting);
	const isDirty = form.useSelector((state) => state.isDirty);

	return (
		<Card>
			<CardHeader>
				<CardHeading info={AUTH_MESSAGE.PROFILE_DESCRIPTION}>
					{AUTH_MESSAGE.PROFILE_TITLE}
				</CardHeading>
			</CardHeader>
			<CardContent>
				<form
					onSubmit={onSubmit}
					class="flex flex-col gap-4 sm:flex-row sm:items-end"
				>
					<form.Field name="name">
						{(field): JSX.Element => (
							<Field
								id={PROFILE_NAME_ID}
								label={AUTH_MESSAGE.FIELD_NAME}
								errorMap={field().state.meta.errorMap}
								class="flex-1"
							>
								{(control): JSX.Element => (
									<Input
										{...control}
										autocomplete="name"
										placeholder={AUTH_MESSAGE.NAME_PLACEHOLDER}
										value={field().state.value}
										onBlur={() => field().handleBlur()}
										onInput={(event) =>
											field().handleChange(event.currentTarget.value)
										}
									/>
								)}
							</Field>
						)}
					</form.Field>
					<Button type="submit" disabled={!isDirty()} pending={isSubmitting()}>
						{isSubmitting()
							? AUTH_MESSAGE.PROFILE_SAVING
							: AUTH_MESSAGE.PROFILE_SAVE}
					</Button>
				</form>
			</CardContent>
		</Card>
	);
};
