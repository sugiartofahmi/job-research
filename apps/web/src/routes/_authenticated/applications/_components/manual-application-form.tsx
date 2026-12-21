import { Button } from "@app/components/ui/button";
import { CollapsibleSection } from "@app/components/ui/collapsible-section";
import { Field } from "@app/components/ui/field";
import { Input } from "@app/components/ui/input";
import {
	applicationCreateManualInputSchema,
	type TApplication,
} from "@app/schemas";
import { Plus } from "@lucide/solid";
import type { JSX } from "@solidjs/web";
import { type Component, createSignal, createUniqueId } from "solid-js";
import { APPLICATION_MESSAGE } from "#/routes/_authenticated/applications/_constants/application-constants.ts";
import { useApplicationCreateManual } from "#/routes/_authenticated/applications/_hooks/use-applications.ts";

type TManualApplicationFormProps = {
	onCreated?: (application: TApplication) => void;
};

export const ManualApplicationForm: Component<TManualApplicationFormProps> = (
	props,
): JSX.Element => {
	const fieldId = createUniqueId();
	const [isOpen, setIsOpen] = createSignal(false);
	const [jobUrl, setJobUrl] = createSignal("");
	const [validationError, setValidationError] = createSignal<string | null>(
		null,
	);

	const createManual = useApplicationCreateManual((created): void => {
		setJobUrl("");
		setValidationError(null);
		setIsOpen(false);
		const callback = props.onCreated;
		const hasCallback = !!callback;
		if (hasCallback) {
			callback(created);
		}
	});

	const handleSubmit = (event: SubmitEvent): void => {
		event.preventDefault();
		const trimmed = jobUrl().trim();
		const parsed = applicationCreateManualInputSchema.safeParse({
			jobUrl: trimmed,
		});
		const isInvalid = !parsed.success;
		if (isInvalid) {
			const issue = parsed.error.issues[0];
			const message = issue?.message ?? "Enter a valid job posting URL";
			setValidationError(message);
			return;
		}
		setValidationError(null);
		createManual.mutate(parsed.data);
	};

	const errors = (): readonly unknown[] => {
		const message = validationError();
		const hasError = !!message;
		return hasError ? [{ message }] : [];
	};

	return (
		<CollapsibleSection
			title={APPLICATION_MESSAGE.MANUAL_TITLE}
			description={APPLICATION_MESSAGE.MANUAL_DESCRIPTION}
			open={isOpen()}
			onOpenChange={setIsOpen}
		>
			<form
				onSubmit={handleSubmit}
				class="flex flex-col gap-3 pt-1 sm:flex-row sm:items-end"
			>
				<Field
					id={fieldId}
					label={APPLICATION_MESSAGE.MANUAL_URL_LABEL}
					errors={errors()}
					class="flex-1"
				>
					{(control): JSX.Element => (
						<Input
							{...control}
							type="url"
							value={jobUrl()}
							placeholder={APPLICATION_MESSAGE.MANUAL_URL_PLACEHOLDER}
							disabled={createManual.isPending}
							onInput={(event): void => {
								setJobUrl(event.currentTarget.value);
								const hasError = !!validationError();
								if (hasError) {
									setValidationError(null);
								}
							}}
						/>
					)}
				</Field>
				<Button type="submit" pending={createManual.isPending}>
					<Plus class="size-4" />
					{createManual.isPending
						? APPLICATION_MESSAGE.MANUAL_SUBMITTING
						: APPLICATION_MESSAGE.MANUAL_SUBMIT}
				</Button>
			</form>
		</CollapsibleSection>
	);
};
