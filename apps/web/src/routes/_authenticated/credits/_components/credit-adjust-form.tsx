import { Button } from "@app/components/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@app/components/ui/card";
import { Field } from "@app/components/ui/field";
import { Input } from "@app/components/ui/input";
import {
	Select,
	SelectContent,
	SelectTrigger,
	type TSelectOption,
} from "@app/components/ui/select";
import { CREDIT_MESSAGE } from "@app/messages";
import {
	CREDIT_TRANSACTION_CATEGORY,
	creditAdjustInputSchema,
	type TCreditAdjustInput,
} from "@app/schemas";
import { createForm } from "@app/solid/form";
import type { JSX } from "@solidjs/web";
import { type Component, Show } from "solid-js";
import type { z } from "zod";
import { useSession } from "#/libs/auth/use-session.ts";
import { formSubmitHandler } from "#/libs/forms/form-hook.ts";
import { useCreditAdjust } from "#/routes/_authenticated/credits/_hooks/use-credits.ts";

type TCreditAdjustCategory =
	| typeof CREDIT_TRANSACTION_CATEGORY.ADMIN_ADJUSTMENT
	| typeof CREDIT_TRANSACTION_CATEGORY.REFUND;

type TCreditAdjustFormValues = z.input<typeof creditAdjustInputSchema>;

const DEFAULT_VALUES: TCreditAdjustFormValues = {
	userId: "",
	amount: 1,
	category: CREDIT_TRANSACTION_CATEGORY.ADMIN_ADJUSTMENT,
	referenceId: undefined,
};

const CATEGORY_OPTIONS: readonly TSelectOption[] = [
	{
		value: CREDIT_TRANSACTION_CATEGORY.ADMIN_ADJUSTMENT,
		label: CREDIT_MESSAGE.CATEGORY_ADMIN_ADJUSTMENT,
	},
	{
		value: CREDIT_TRANSACTION_CATEGORY.REFUND,
		label: CREDIT_MESSAGE.CATEGORY_REFUND,
	},
];

const toAdjustCategory = (value: string): TCreditAdjustCategory => {
	const isRefund = value === CREDIT_TRANSACTION_CATEGORY.REFUND;
	if (isRefund) {
		return CREDIT_TRANSACTION_CATEGORY.REFUND;
	}
	return CREDIT_TRANSACTION_CATEGORY.ADMIN_ADJUSTMENT;
};

const buildAdjustPayload = (
	values: TCreditAdjustFormValues,
): TCreditAdjustInput => {
	const trimmedReference = values.referenceId?.trim() ?? "";
	const hasReference = trimmedReference.length > 0;
	return {
		userId: values.userId.trim(),
		amount: values.amount,
		category: values.category ?? CREDIT_TRANSACTION_CATEGORY.ADMIN_ADJUSTMENT,
		referenceId: hasReference ? trimmedReference : undefined,
	};
};

export const CreditAdjustForm: Component = (): JSX.Element => {
	const session = useSession();

	const adjustMutation = useCreditAdjust(() => {
		form.reset();
	});

	const form = createForm<TCreditAdjustFormValues>(() => ({
		defaultValues: DEFAULT_VALUES,
		validators: {
			onChange: creditAdjustInputSchema,
			onSubmit: creditAdjustInputSchema,
		},
		onSubmit: ({ value }): void => {
			const payload = buildAdjustPayload(value);
			void adjustMutation.mutate(payload);
		},
	}));

	const onSubmit = formSubmitHandler(form);

	const applyCurrentUserId = (): void => {
		const currentUserId = session()?.user.id;
		const isUserMissing = !currentUserId;
		if (isUserMissing) {
			return;
		}
		form.setFieldValue("userId", currentUserId);
	};

	const hasSessionUser = (): boolean => !!session()?.user.id;

	return (
		<Card>
			<CardHeader>
				<CardTitle>{CREDIT_MESSAGE.ADJUST_TITLE}</CardTitle>
				<CardDescription>{CREDIT_MESSAGE.ADJUST_DESCRIPTION}</CardDescription>
			</CardHeader>
			<CardContent>
				<form
					onSubmit={onSubmit}
					class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
				>
					<form.Field name="userId">
						{(field): JSX.Element => {
							const currentField = field();
							return (
								<Field
									id={currentField.name}
									label={CREDIT_MESSAGE.FIELD_USER_ID}
									errors={currentField.state.meta.errors}
									labelAside={
										<Show when={hasSessionUser()}>
											<Button
												type="button"
												variant="ghost"
												size="xs"
												onClick={applyCurrentUserId}
											>
												{CREDIT_MESSAGE.USE_MY_ID}
											</Button>
										</Show>
									}
								>
									{(control): JSX.Element => (
										<Input
											{...control}
											placeholder={CREDIT_MESSAGE.USER_ID_PLACEHOLDER}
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
					<form.Field name="amount">
						{(field): JSX.Element => {
							const currentField = field();
							return (
								<Field
									id={currentField.name}
									label={CREDIT_MESSAGE.FIELD_AMOUNT}
									errors={currentField.state.meta.errors}
								>
									{(control): JSX.Element => (
										<Input
											{...control}
											type="number"
											step="1"
											placeholder={CREDIT_MESSAGE.AMOUNT_PLACEHOLDER}
											value={String(currentField.state.value)}
											onBlur={() => currentField.handleBlur()}
											onInput={(event) => {
												const rawValue = event.currentTarget.value;
												const parsed = Number.parseInt(rawValue, 10);
												const isInvalidNumber = Number.isNaN(parsed);
												currentField.handleChange(isInvalidNumber ? 0 : parsed);
											}}
										/>
									)}
								</Field>
							);
						}}
					</form.Field>
					<form.Field name="category">
						{(field): JSX.Element => {
							const currentField = field();
							return (
								<Field
									id={currentField.name}
									label={CREDIT_MESSAGE.FIELD_CATEGORY}
									errors={currentField.state.meta.errors}
								>
									{(control): JSX.Element => (
										<Select
											options={CATEGORY_OPTIONS}
											value={
												currentField.state.value ??
												CREDIT_TRANSACTION_CATEGORY.ADMIN_ADJUSTMENT
											}
											onChange={(nextValue) => {
												const category = toAdjustCategory(nextValue);
												currentField.handleChange(category);
											}}
										>
											<SelectTrigger
												{...control}
												class="w-full"
												onBlur={() => currentField.handleBlur()}
											/>
											<SelectContent />
										</Select>
									)}
								</Field>
							);
						}}
					</form.Field>
					<form.Field name="referenceId">
						{(field): JSX.Element => {
							const currentField = field();
							return (
								<Field
									id={currentField.name}
									label={CREDIT_MESSAGE.FIELD_REFERENCE_ID}
									errors={currentField.state.meta.errors}
								>
									{(control): JSX.Element => (
										<Input
											{...control}
											placeholder={CREDIT_MESSAGE.REFERENCE_ID_PLACEHOLDER}
											value={currentField.state.value ?? ""}
											onBlur={() => currentField.handleBlur()}
											onInput={(event) => {
												const rawValue = event.currentTarget.value;
												const trimmed = rawValue.trim();
												const isBlank = trimmed.length === 0;
												currentField.handleChange(
													isBlank ? undefined : rawValue,
												);
											}}
										/>
									)}
								</Field>
							);
						}}
					</form.Field>
					<div class="sm:col-span-2 lg:col-span-4 flex justify-end">
						<Button type="submit" pending={adjustMutation.isPending}>
							{adjustMutation.isPending
								? CREDIT_MESSAGE.ADJUSTING
								: CREDIT_MESSAGE.ADJUST_ACTION}
						</Button>
					</div>
				</form>
			</CardContent>
		</Card>
	);
};
