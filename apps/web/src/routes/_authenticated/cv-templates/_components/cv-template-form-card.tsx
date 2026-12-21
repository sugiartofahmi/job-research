import { Button } from "@app/components/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardFooter,
	CardHeader,
	CardTitle,
} from "@app/components/ui/card";
import { Field } from "@app/components/ui/field";
import { Input } from "@app/components/ui/input";
import { Label } from "@app/components/ui/label";
import { Switch } from "@app/components/ui/switch";
import { Textarea } from "@app/components/ui/textarea";
import { APP_MESSAGE, CV_TEMPLATE_MESSAGE } from "@app/messages";
import {
	cvTemplateCreateInputSchema,
	type TCvTemplate,
	type TCvTemplateCreateInput,
	type TCvTemplateUpdateInput,
} from "@app/schemas";
import { createForm } from "@app/solid/form";
import type { JSX } from "@solidjs/web";
import { type Component, Show } from "solid-js";
import { z } from "zod";
import { formSubmitHandler } from "#/libs/forms/form-hook.ts";

type TCvTemplateFormCardProps = {
	template: TCvTemplate | null;
	isPending: boolean;
	onCancelEdit: () => void;
	onCreate: (input: TCvTemplateCreateInput) => void;
	onUpdate: (input: TCvTemplateUpdateInput) => void;
};

type TCvTemplateFormValues = z.input<typeof cvTemplateCreateInputSchema>;

const editTemplateFormSchema = z.object({
	key: z.string(),
	name: z.string().trim().min(1).max(150),
	description: z.string().trim().max(500).nullable().optional(),
	htmlContent: z.string(),
	isActive: z.boolean().default(true),
});

const initialValuesOf = (
	template: TCvTemplate | null,
): TCvTemplateFormValues => {
	const hasTemplate = !!template;
	if (hasTemplate) {
		return {
			key: template.key,
			name: template.name,
			description: template.description ?? "",
			htmlContent: "",
			isActive: template.isActive,
		};
	}
	return {
		key: "",
		name: "",
		description: "",
		htmlContent: "",
		isActive: true,
	};
};

const buildCreatePayload = (
	values: TCvTemplateFormValues,
): TCvTemplateCreateInput => {
	const trimmedDescription = values.description?.trim() ?? "";
	const hasDescription = trimmedDescription.length > 0;
	return {
		key: values.key.trim(),
		name: values.name.trim(),
		description: hasDescription ? trimmedDescription : null,
		htmlContent: values.htmlContent,
		isActive: values.isActive ?? true,
	};
};

const buildUpdatePayload = (
	templateId: string,
	values: TCvTemplateFormValues,
): TCvTemplateUpdateInput => {
	const trimmedDescription = values.description?.trim() ?? "";
	const hasDescription = trimmedDescription.length > 0;
	const trimmedHtml = values.htmlContent.trim();
	const hasHtml = trimmedHtml.length > 0;
	return {
		id: templateId,
		name: values.name.trim(),
		description: hasDescription ? trimmedDescription : null,
		htmlContent: hasHtml ? values.htmlContent : undefined,
		isActive: values.isActive ?? true,
	};
};

export const CvTemplateFormCard: Component<TCvTemplateFormCardProps> = (
	props,
): JSX.Element => {
	const editingTemplate = props.template;
	const isEditMode = !!editingTemplate;
	const formSchema = isEditMode
		? editTemplateFormSchema
		: cvTemplateCreateInputSchema;

	const form = createForm<TCvTemplateFormValues>(() => ({
		defaultValues: initialValuesOf(editingTemplate),
		validators: {
			onChange: formSchema,
			onSubmit: formSchema,
		},
		onSubmit: ({ value }): void => {
			if (isEditMode) {
				const updatePayload = buildUpdatePayload(editingTemplate.id, value);
				props.onUpdate(updatePayload);
				return;
			}
			const createPayload = buildCreatePayload(value);
			props.onCreate(createPayload);
		},
	}));

	const onSubmit = formSubmitHandler(form);

	const submitLabel = (): string => {
		if (isEditMode) {
			return props.isPending
				? CV_TEMPLATE_MESSAGE.UPDATING
				: CV_TEMPLATE_MESSAGE.UPDATE_ACTION;
		}
		return props.isPending
			? CV_TEMPLATE_MESSAGE.CREATING
			: CV_TEMPLATE_MESSAGE.CREATE_ACTION;
	};

	return (
		<form onSubmit={onSubmit}>
			<Card>
				<CardHeader>
					<CardTitle>
						{isEditMode
							? CV_TEMPLATE_MESSAGE.EDIT_TITLE
							: CV_TEMPLATE_MESSAGE.CREATE_TITLE}
					</CardTitle>
					<CardDescription>
						{isEditMode
							? CV_TEMPLATE_MESSAGE.EDIT_DESCRIPTION
							: CV_TEMPLATE_MESSAGE.CREATE_DESCRIPTION}
					</CardDescription>
				</CardHeader>
				<CardContent class="flex flex-col gap-4">
					<div class="grid gap-4 sm:grid-cols-2">
						<form.Field name="key">
							{(field): JSX.Element => {
								const currentField = field();
								return (
									<Field
										id={currentField.name}
										label={CV_TEMPLATE_MESSAGE.FIELD_KEY}
										errors={currentField.state.meta.errors}
									>
										{(control): JSX.Element => (
											<Input
												{...control}
												placeholder={CV_TEMPLATE_MESSAGE.KEY_PLACEHOLDER}
												value={currentField.state.value}
												disabled={isEditMode}
												onBlur={() => currentField.handleBlur()}
												onInput={(event) => {
													const nextValue = event.currentTarget.value;
													currentField.handleChange(nextValue);
												}}
											/>
										)}
									</Field>
								);
							}}
						</form.Field>
						<form.Field name="name">
							{(field): JSX.Element => {
								const currentField = field();
								return (
									<Field
										id={currentField.name}
										label={CV_TEMPLATE_MESSAGE.FIELD_NAME}
										errors={currentField.state.meta.errors}
									>
										{(control): JSX.Element => (
											<Input
												{...control}
												placeholder={CV_TEMPLATE_MESSAGE.NAME_PLACEHOLDER}
												value={currentField.state.value}
												onBlur={() => currentField.handleBlur()}
												onInput={(event) => {
													const nextValue = event.currentTarget.value;
													currentField.handleChange(nextValue);
												}}
											/>
										)}
									</Field>
								);
							}}
						</form.Field>
					</div>
					<form.Field name="description">
						{(field): JSX.Element => {
							const currentField = field();
							return (
								<Field
									id={currentField.name}
									label={CV_TEMPLATE_MESSAGE.FIELD_DESCRIPTION}
									errors={currentField.state.meta.errors}
								>
									{(control): JSX.Element => (
										<Textarea
											{...control}
											class="min-h-16"
											placeholder={CV_TEMPLATE_MESSAGE.DESCRIPTION_PLACEHOLDER}
											value={currentField.state.value ?? ""}
											onBlur={() => currentField.handleBlur()}
											onInput={(event) => {
												const nextValue = event.currentTarget.value;
												currentField.handleChange(nextValue);
											}}
										/>
									)}
								</Field>
							);
						}}
					</form.Field>
					<form.Field name="htmlContent">
						{(field): JSX.Element => {
							const currentField = field();
							return (
								<Field
									id={currentField.name}
									label={CV_TEMPLATE_MESSAGE.FIELD_HTML_CONTENT}
									errors={currentField.state.meta.errors}
								>
									{(control): JSX.Element => (
										<Textarea
											{...control}
											class="min-h-36 font-mono text-xs"
											placeholder={
												isEditMode
													? CV_TEMPLATE_MESSAGE.HTML_CONTENT_EDIT_PLACEHOLDER
													: CV_TEMPLATE_MESSAGE.HTML_CONTENT_PLACEHOLDER
											}
											value={currentField.state.value}
											onBlur={() => currentField.handleBlur()}
											onInput={(event) => {
												const nextValue = event.currentTarget.value;
												currentField.handleChange(nextValue);
											}}
										/>
									)}
								</Field>
							);
						}}
					</form.Field>
					<form.Field name="isActive">
						{(field): JSX.Element => {
							const currentField = field();
							return (
								<div class="flex items-center gap-3">
									<Switch
										id={currentField.name}
										checked={currentField.state.value ?? true}
										onChange={(checked) => currentField.handleChange(checked)}
									/>
									<Label for={currentField.name}>
										{CV_TEMPLATE_MESSAGE.FIELD_IS_ACTIVE}
									</Label>
								</div>
							);
						}}
					</form.Field>
				</CardContent>
				<CardFooter class="justify-end gap-2 border-t pt-6">
					<Show when={isEditMode}>
						<Button
							type="button"
							variant="outline"
							onClick={props.onCancelEdit}
						>
							{APP_MESSAGE.CANCEL}
						</Button>
					</Show>
					<Button type="submit" pending={props.isPending}>
						{submitLabel()}
					</Button>
				</CardFooter>
			</Card>
		</form>
	);
};
