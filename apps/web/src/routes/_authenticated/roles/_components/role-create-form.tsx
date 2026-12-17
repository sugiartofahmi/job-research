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
import { Field } from "@app/components/ui/field";
import { FieldError } from "@app/components/ui/field-error";
import { Input } from "@app/components/ui/input";
import { Textarea } from "@app/components/ui/textarea";
import { APP_MESSAGE, ROLE_MESSAGE } from "@app/messages";
import { Link } from "@tanstack/solid-router";
import { ConfirmDialog } from "#/routes/_authenticated/_components/confirm-dialog.tsx";
import { PermissionChecklist } from "#/routes/_authenticated/roles/_components/permission-checklist.tsx";
import { useRoleCreateForm } from "#/routes/_authenticated/roles/_hooks/use-role-create-form.ts";

export const RoleCreateForm: Component = (): JSX.Element => {
	const { form, onSubmit, confirm, isPending, onLabelChange } =
		useRoleCreateForm();

	return (
		<form onSubmit={onSubmit}>
			<Card>
				<CardHeader>
					<CardHeading info={ROLE_MESSAGE.CREATE_DETAILS_DESCRIPTION}>
						{ROLE_MESSAGE.DETAILS_TITLE}
					</CardHeading>
				</CardHeader>
				<CardContent class="flex flex-col gap-6">
					<div class="grid gap-6 sm:grid-cols-2">
						<form.Field name="label">
							{(field): JSX.Element => (
								<Field
									id={field().name}
									label={ROLE_MESSAGE.FIELD_LABEL}
									errors={field().state.meta.errors}
								>
									{(control): JSX.Element => (
										<Input
											{...control}
											placeholder={ROLE_MESSAGE.LABEL_PLACEHOLDER}
											value={field().state.value}
											onBlur={() => field().handleBlur()}
											onInput={(event) =>
												onLabelChange(event.currentTarget.value)
											}
										/>
									)}
								</Field>
							)}
						</form.Field>
						<form.Field name="key">
							{(field): JSX.Element => (
								<Field
									id={field().name}
									label={ROLE_MESSAGE.FIELD_KEY}
									errors={field().state.meta.errors}
								>
									{(control): JSX.Element => (
										<Input
											{...control}
											placeholder={ROLE_MESSAGE.KEY_PLACEHOLDER}
											value={field().state.value}
											disabled
										/>
									)}
								</Field>
							)}
						</form.Field>
					</div>
					<form.Field name="description">
						{(field): JSX.Element => (
							<Field
								id={field().name}
								label={ROLE_MESSAGE.FIELD_DESCRIPTION}
								errors={field().state.meta.errors}
							>
								{(control): JSX.Element => (
									<Textarea
										{...control}
										placeholder={ROLE_MESSAGE.DESCRIPTION_PLACEHOLDER}
										value={field().state.value ?? ""}
										onBlur={() => field().handleBlur()}
										onInput={(event) =>
											field().handleChange(event.currentTarget.value)
										}
									/>
								)}
							</Field>
						)}
					</form.Field>
					<form.Field name="permissions">
						{(field): JSX.Element => (
							<div class="flex flex-col gap-2">
								<span class="text-sm font-medium">
									{ROLE_MESSAGE.FIELD_PERMISSIONS}
								</span>
								<PermissionChecklist
									value={field().state.value ?? []}
									onChange={(next) => field().handleChange([...next])}
								/>
								<FieldError errors={field().state.meta.errors} />
							</div>
						)}
					</form.Field>
				</CardContent>
				<CardFooter class="justify-end gap-2 border-t pt-6">
					<Button as={Link} to="/roles" variant="outline">
						{APP_MESSAGE.CANCEL}
					</Button>
					<Button type="submit" pending={isPending()}>
						{isPending() ? ROLE_MESSAGE.CREATING : ROLE_MESSAGE.CREATE_ACTION}
					</Button>
				</CardFooter>
			</Card>
			<ConfirmDialog
				open={confirm.open()}
				title={ROLE_MESSAGE.CREATE_CONFIRM_TITLE}
				description={ROLE_MESSAGE.CREATE_CONFIRM_DESCRIPTION}
				onOpenChange={confirm.onOpenChange}
				onConfirm={confirm.onConfirm}
			/>
		</form>
	);
};
