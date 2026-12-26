import { Button } from "@app/components/ui/button";
import {
	Card,
	CardContent,
	CardFooter,
	CardHeader,
} from "@app/components/ui/card";
import { CardHeading } from "@app/components/ui/card-heading";
import { Input } from "@app/components/ui/input";
import { Label } from "@app/components/ui/label";
import { Textarea } from "@app/components/ui/textarea";
import { profileUpdateInputSchema, type TUserProfile } from "@app/schemas";
import { Save } from "@lucide/solid";
import type { JSX } from "@solidjs/web";
import { type Component, createSignal, createStore, Show } from "solid-js";
import { toast } from "solid-sonner";
import { ProfileCvSections } from "#/routes/_authenticated/profile/_components/profile-cv-sections.tsx";
import { useProfileUpdate } from "#/routes/_authenticated/profile/_hooks/use-profile.ts";
import {
	formStateToUpdateInput,
	profileToFormState,
	type TProfileFormState,
} from "#/routes/_authenticated/profile/_utils/profile-form-mapper.ts";

type TProfileCvFormProps = {
	profile: TUserProfile;
	readOnly?: boolean;
};

export const ProfileCvForm: Component<TProfileCvFormProps> = (
	props,
): JSX.Element => {
	const [formState, setFormState] = createStore<TProfileFormState>(
		() => profileToFormState(props.profile),
		undefined,
		{ key: null },
	);
	const [validationMessage, setValidationMessage] = createSignal<string | null>(
		null,
	);
	const updateMutation = useProfileUpdate();

	const isReadOnly = (): boolean => !!props.readOnly;

	const handleSubmit = (event: SubmitEvent): void => {
		event.preventDefault();
		const hasReadOnly = isReadOnly();
		if (hasReadOnly) {
			return;
		}
		setValidationMessage(null);
		const candidatePayload = formStateToUpdateInput(
			formState,
			props.profile.cvContent.links,
		);
		const parsedResult = profileUpdateInputSchema.safeParse(candidatePayload);
		const isValidationFailed = !parsedResult.success;
		if (isValidationFailed) {
			const firstIssue = parsedResult.error.issues[0];
			const issuePath = firstIssue ? firstIssue.path.join(".") : "";
			const hasPath = issuePath.length > 0;
			const baseMessage = firstIssue
				? firstIssue.message
				: "Invalid profile data";
			const fullMessage = hasPath
				? `${issuePath}: ${baseMessage}`
				: baseMessage;
			setValidationMessage(fullMessage);
			toast.error(fullMessage);
			return;
		}
		void updateMutation.mutate(parsedResult.data);
	};

	return (
		<form onSubmit={handleSubmit} class="flex flex-col gap-6">
			<Card>
				<CardHeader>
					<CardHeading>Basic Information</CardHeading>
				</CardHeader>
				<CardContent class="flex flex-col gap-4">
					<div class="grid gap-4 sm:grid-cols-2">
						<div class="flex flex-col gap-2">
							<Label for="profile-full-name">Full Name</Label>
							<Input
								id="profile-full-name"
								placeholder="Jane Doe"
								value={formState.fullName}
								disabled={isReadOnly()}
								onInput={(event) => {
									const nextValue = event.currentTarget.value;
									setFormState((draft) => {
										draft.fullName = nextValue;
									});
								}}
							/>
						</div>
						<div class="flex flex-col gap-2">
							<Label for="profile-headline">Headline</Label>
							<Input
								id="profile-headline"
								placeholder="Staff Software Engineer"
								value={formState.headline}
								disabled={isReadOnly()}
								onInput={(event) => {
									const nextValue = event.currentTarget.value;
									setFormState((draft) => {
										draft.headline = nextValue;
									});
								}}
							/>
						</div>
						<div class="flex flex-col gap-2">
							<Label for="profile-email">Email</Label>
							<Input
								id="profile-email"
								type="email"
								placeholder="jane@example.com"
								value={formState.email}
								disabled={isReadOnly()}
								onInput={(event) => {
									const nextValue = event.currentTarget.value;
									setFormState((draft) => {
										draft.email = nextValue;
									});
								}}
							/>
						</div>
						<div class="flex flex-col gap-2">
							<Label for="profile-phone">Phone</Label>
							<Input
								id="profile-phone"
								placeholder="+62 812 3456 7890"
								value={formState.phone}
								disabled={isReadOnly()}
								onInput={(event) => {
									const nextValue = event.currentTarget.value;
									setFormState((draft) => {
										draft.phone = nextValue;
									});
								}}
							/>
						</div>
						<div class="flex flex-col gap-2">
							<Label for="profile-location">Location</Label>
							<Input
								id="profile-location"
								placeholder="Jakarta, Indonesia"
								value={formState.location}
								disabled={isReadOnly()}
								onInput={(event) => {
									const nextValue = event.currentTarget.value;
									setFormState((draft) => {
										draft.location = nextValue;
									});
								}}
							/>
						</div>
						<div class="flex flex-col gap-2">
							<Label for="profile-linkedin">LinkedIn URL</Label>
							<Input
								id="profile-linkedin"
								type="url"
								placeholder="https://linkedin.com/in/username"
								value={formState.linkedinUrl}
								disabled={isReadOnly()}
								onInput={(event) => {
									const nextValue = event.currentTarget.value;
									setFormState((draft) => {
										draft.linkedinUrl = nextValue;
									});
								}}
							/>
						</div>
						<div class="flex flex-col gap-2 sm:col-span-2">
							<Label for="profile-portfolio">Portfolio URL</Label>
							<Input
								id="profile-portfolio"
								type="url"
								placeholder="https://portfolio.example.com"
								value={formState.portfolioUrl}
								disabled={isReadOnly()}
								onInput={(event) => {
									const nextValue = event.currentTarget.value;
									setFormState((draft) => {
										draft.portfolioUrl = nextValue;
									});
								}}
							/>
						</div>
					</div>
					<div class="flex flex-col gap-2">
						<Label for="profile-summary">Professional Summary</Label>
						<Textarea
							id="profile-summary"
							placeholder="Concise summary of your experience and focus areas..."
							value={formState.summary}
							disabled={isReadOnly()}
							onInput={(event) => {
								const nextValue = event.currentTarget.value;
								setFormState((draft) => {
									draft.summary = nextValue;
								});
							}}
						/>
					</div>
				</CardContent>
			</Card>

			<ProfileCvSections
				formState={formState}
				setFormState={setFormState}
				disabled={isReadOnly()}
			/>

			<Show when={validationMessage()} keyed>
				{(message): JSX.Element => (
					<p role="alert" class="text-sm text-destructive">
						{message}
					</p>
				)}
			</Show>

			<Show when={!isReadOnly()}>
				<Card>
					<CardFooter class="justify-end pt-0">
						<Button type="submit" pending={updateMutation.isPending}>
							<Save />
							{updateMutation.isPending ? "Saving..." : "Save Profile"}
						</Button>
					</CardFooter>
				</Card>
			</Show>
		</form>
	);
};
