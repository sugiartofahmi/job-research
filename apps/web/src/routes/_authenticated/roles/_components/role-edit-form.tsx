import type { JSX } from "@solidjs/web";
import { type Component, Show } from "solid-js";
import { Guard } from "@app/components/guard/guard";
import { Button, buttonVariants } from "@app/components/ui/button";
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
import { PERMISSION } from "@app/permissions";
import type { TRoleDto } from "@app/schemas";
import { Link } from "@tanstack/solid-router";
import { Pencil } from "@lucide/solid";
import { ConfirmDialog } from "#/routes/_authenticated/_components/confirm-dialog.tsx";
import { PermissionChecklist } from "#/routes/_authenticated/roles/_components/permission-checklist.tsx";
import { useRoleEditForm } from "#/routes/_authenticated/roles/_hooks/use-role-edit-form.ts";

type TRoleEditFormProps = {
	role: TRoleDto;
	readOnly: boolean;
	editable: boolean;
};

export const RoleEditForm: Component<TRoleEditFormProps> = (
	props,
): JSX.Element => {
	const { form, onSubmit, confirm, isPending } = useRoleEditForm(
		() => props.role,
	);

	return (
		<form onSubmit={onSubmit}>
			<Card>
				<CardHeader>
					<CardHeading info={ROLE_MESSAGE.EDIT_DETAILS_DESCRIPTION}>
						{ROLE_MESSAGE.DETAILS_TITLE}
					</CardHeading>
				</CardHeader>
				<CardContent class="flex flex-col gap-6">
					<Show when={props.role.fixed}>
						<p class="rounded-lg border border-border bg-muted p-3 text-sm text-muted-foreground">
							{ROLE_MESSAGE.FIXED}
						</p>
					</Show>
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
										disabled={props.readOnly}
										onBlur={() => field().handleBlur()}
										onInput={(event) =>
											field().handleChange(event.currentTarget.value)
										}
									/>
								)}
							</Field>
						)}
					</form.Field>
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
										disabled={props.readOnly}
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
									value={field().state.value}
									disabled={props.readOnly}
									onChange={(next) => field().handleChange([...next])}
								/>
								<FieldError errors={field().state.meta.errors} />
							</div>
						)}
					</form.Field>
				</CardContent>
				<CardFooter class="justify-end gap-2 border-t pt-6">
					<Button as={Link} to="/roles" variant="outline">
						{props.readOnly ? ROLE_MESSAGE.BACK_TO_ROLES : APP_MESSAGE.CANCEL}
					</Button>
					<Show when={props.readOnly && props.editable}>
						<Guard permissions={[PERMISSION.ROLE_UPDATE]}>
							<Link
								to="/roles/$key/edit"
								params={{ key: props.role.key }}
								class={buttonVariants()}
							>
								<Pencil />
								{ROLE_MESSAGE.EDIT_ACTION}
							</Link>
						</Guard>
					</Show>
					<Show when={!props.readOnly}>
						<Button type="submit" pending={isPending()}>
							{isPending() ? ROLE_MESSAGE.SAVING : ROLE_MESSAGE.SAVE_CHANGES}
						</Button>
					</Show>
				</CardFooter>
			</Card>
			<ConfirmDialog
				open={confirm.open()}
				title={ROLE_MESSAGE.UPDATE_CONFIRM_TITLE}
				description={ROLE_MESSAGE.UPDATE_CONFIRM_DESCRIPTION}
				onOpenChange={confirm.onOpenChange}
				onConfirm={confirm.onConfirm}
			/>
		</form>
	);
};
