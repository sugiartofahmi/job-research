import { Guard } from "@app/components/guard/guard";
import { cn } from "@app/components/lib/utils";
import { Badge } from "@app/components/ui/badge";
import { Button } from "@app/components/ui/button";
import {
	Card,
	CardContent,
	CardFooter,
	CardHeader,
} from "@app/components/ui/card";
import { CardHeading } from "@app/components/ui/card-heading";
import { Checkbox } from "@app/components/ui/checkbox";
import { Input } from "@app/components/ui/input";
import { Label } from "@app/components/ui/label";
import {
	Select,
	SelectContent,
	SelectTrigger,
} from "@app/components/ui/select";
import { Textarea } from "@app/components/ui/textarea";
import { PERMISSION } from "@app/permissions";
import {
	APPLICATION_CV_STATUS,
	APPLICATION_STATUS,
	cvContentSchema,
	EMPLOYMENT_TYPE,
	type TApplication,
	type TApplicationCv,
	type TApplicationCvStatus,
	type TEmploymentType,
} from "@app/schemas";
import {
	ExternalLink,
	FileText,
	Plus,
	RefreshCw,
	Save,
	Trash2,
} from "@lucide/solid";
import type { JSX } from "@solidjs/web";
import { type Component, createSignal, createStore, For, Show } from "solid-js";
import { toast } from "solid-sonner";
import { match } from "ts-pattern";
import {
	APPLICATION_CV_STATUS_LABEL,
	APPLICATION_EMPLOYMENT_TYPE_OPTIONS,
	APPLICATION_MESSAGE,
} from "#/routes/_authenticated/applications/_constants/application-constants.ts";
import {
	useApplicationGetCvPdf,
	useApplicationRecompileCv,
	useApplicationUpdateCv,
} from "#/routes/_authenticated/applications/_hooks/use-applications.ts";
import {
	createEmptyCvExperience,
	createEmptyCvProject,
	createEmptyCvSkill,
	cvContentToStudioState,
	studioStateToCvContent,
	type TCvStudioFormState,
} from "#/routes/_authenticated/applications/_utils/application-cv-mapper.ts";

type TApplicationCvStudioProps = {
	application: TApplication;
};

type TCvEditorProps = {
	applicationId: string;
	cv: TApplicationCv;
};

const cvStatusStyle = (status: TApplicationCvStatus): string =>
	match(status)
		.with(
			APPLICATION_CV_STATUS.PENDING,
			() => "border-zinc-500/30 bg-zinc-500/10 text-zinc-300",
		)
		.with(
			APPLICATION_CV_STATUS.PROCESSING,
			() => "border-sky-500/30 bg-sky-500/10 text-sky-300",
		)
		.with(
			APPLICATION_CV_STATUS.READY,
			() => "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
		)
		.with(
			APPLICATION_CV_STATUS.FAILED,
			() => "border-rose-500/30 bg-rose-500/10 text-rose-300",
		)
		.exhaustive();

const toEmploymentType = (value: string): TEmploymentType => {
	const isContract = value === EMPLOYMENT_TYPE.CONTRACT;
	if (isContract) {
		return EMPLOYMENT_TYPE.CONTRACT;
	}
	const isFreelance = value === EMPLOYMENT_TYPE.FREELANCE;
	if (isFreelance) {
		return EMPLOYMENT_TYPE.FREELANCE;
	}
	const isInternship = value === EMPLOYMENT_TYPE.INTERNSHIP;
	if (isInternship) {
		return EMPLOYMENT_TYPE.INTERNSHIP;
	}
	const isPartTime = value === EMPLOYMENT_TYPE.PART_TIME;
	if (isPartTime) {
		return EMPLOYMENT_TYPE.PART_TIME;
	}
	return EMPLOYMENT_TYPE.FULL_TIME;
};

const CvStudioEditor: Component<TCvEditorProps> = (props): JSX.Element => {
	const initialState = cvContentToStudioState(props.cv.content);
	const [formState, setFormState] =
		createStore<TCvStudioFormState>(initialState);
	const [validationMessage, setValidationMessage] = createSignal<string | null>(
		null,
	);

	const updateCv = useApplicationUpdateCv();
	const recompileCv = useApplicationRecompileCv();
	const getCvPdf = useApplicationGetCvPdf((output): void => {
		window.open(output.url, "_blank", "noopener,noreferrer");
	});

	const handleSave = (event: SubmitEvent): void => {
		event.preventDefault();
		const nextContent = studioStateToCvContent(formState, props.cv.content);
		const parsed = cvContentSchema.safeParse(nextContent);
		const isInvalid = !parsed.success;
		if (isInvalid) {
			const issue = parsed.error.issues[0];
			const issuePath = issue ? issue.path.join(".") : "";
			const hasPath = issuePath.length > 0;
			const baseMessage =
				issue?.message ?? APPLICATION_MESSAGE.CV_VALIDATION_ERROR;
			const fullMessage = hasPath
				? `${issuePath}: ${baseMessage}`
				: baseMessage;
			setValidationMessage(fullMessage);
			toast.error(fullMessage);
			return;
		}
		setValidationMessage(null);
		updateCv.mutate({
			id: props.applicationId,
			content: parsed.data,
			version: props.cv.version,
		});
	};

	const handleRecompile = (): void => {
		recompileCv.mutate({ id: props.applicationId });
	};

	const handleOpenPdf = (): void => {
		getCvPdf.mutate({ id: props.applicationId });
	};

	const statusBadgeClass = (): string => {
		const style = cvStatusStyle(props.cv.status);
		return cn("font-normal", style);
	};

	const statusLabel = (): string =>
		APPLICATION_CV_STATUS_LABEL[props.cv.status];

	const hasPdf = (): boolean => !!props.cv.pdfFilePath;

	const isBusy = (): boolean => updateCv.isPending || recompileCv.isPending;

	return (
		<form onSubmit={handleSave}>
			<Card>
				<CardHeader class="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
					<div class="flex flex-col gap-2">
						<div class="flex items-center gap-2">
							<CardHeading info={APPLICATION_MESSAGE.CV_STUDIO_DESCRIPTION}>
								{APPLICATION_MESSAGE.CV_STUDIO_TITLE}
							</CardHeading>
							<Badge variant="outline" class={statusBadgeClass()}>
								{statusLabel()}
							</Badge>
						</div>
					</div>
					<div class="flex flex-wrap items-center gap-2">
						<Button
							type="button"
							variant="outline"
							size="sm"
							disabled={!hasPdf()}
							pending={getCvPdf.isPending}
							onClick={handleOpenPdf}
						>
							<ExternalLink class="size-4" />
							{getCvPdf.isPending
								? APPLICATION_MESSAGE.CV_OPENING_PDF
								: APPLICATION_MESSAGE.CV_OPEN_PDF}
						</Button>
						<Guard permissions={[PERMISSION.APPLICATION_UPDATE]}>
							<Button
								type="button"
								variant="outline"
								size="sm"
								disabled={isBusy()}
								pending={recompileCv.isPending}
								onClick={handleRecompile}
							>
								<RefreshCw class="size-4" />
								{recompileCv.isPending
									? APPLICATION_MESSAGE.CV_RECOMPILING
									: APPLICATION_MESSAGE.CV_RECOMPILE}
							</Button>
							<Button
								type="submit"
								size="sm"
								disabled={isBusy()}
								pending={updateCv.isPending}
							>
								<Save class="size-4" />
								{updateCv.isPending
									? APPLICATION_MESSAGE.CV_SAVING
									: APPLICATION_MESSAGE.CV_SAVE}
							</Button>
						</Guard>
					</div>
				</CardHeader>

				<CardContent class="flex flex-col gap-6">
					<Show when={props.cv.errorMessage}>
						{(errorText): JSX.Element => (
							<div class="rounded-lg border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
								{errorText()}
							</div>
						)}
					</Show>

					<Show when={validationMessage()}>
						{(message): JSX.Element => (
							<div class="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">
								{message()}
							</div>
						)}
					</Show>

					<div class="flex flex-col gap-4">
						<div class="flex flex-col gap-2">
							<Label for="cv-headline">{APPLICATION_MESSAGE.CV_HEADLINE}</Label>
							<Input
								id="cv-headline"
								value={formState.headline}
								disabled={isBusy()}
								onInput={(event): void => {
									const nextValue = event.currentTarget.value;
									setFormState((draft) => {
										draft.headline = nextValue;
									});
								}}
							/>
						</div>
						<div class="flex flex-col gap-2">
							<Label for="cv-summary">{APPLICATION_MESSAGE.CV_SUMMARY}</Label>
							<Textarea
								id="cv-summary"
								value={formState.summary}
								disabled={isBusy()}
								onInput={(event): void => {
									const nextValue = event.currentTarget.value;
									setFormState((draft) => {
										draft.summary = nextValue;
									});
								}}
							/>
						</div>
					</div>

					<div class="flex flex-col gap-3">
						<div class="flex items-center justify-between gap-2">
							<h3 class="text-sm font-medium">
								{APPLICATION_MESSAGE.CV_SKILLS}
							</h3>
							<Guard permissions={[PERMISSION.APPLICATION_UPDATE]}>
								<Button
									type="button"
									variant="outline"
									size="sm"
									disabled={isBusy()}
									onClick={(): void => {
										const emptySkill = createEmptyCvSkill();
										setFormState((draft) => {
											draft.skills.push(emptySkill);
										});
									}}
								>
									<Plus class="size-4" />
									{APPLICATION_MESSAGE.CV_ADD_SKILL}
								</Button>
							</Guard>
						</div>
						<For each={formState.skills}>
							{(group, index): JSX.Element => (
								<div class="grid gap-3 rounded-lg border border-border bg-muted/20 p-4 sm:grid-cols-[1fr_2fr_auto] sm:items-end">
									<div class="flex flex-col gap-2">
										<Label for={`cv-skill-category-${index()}`}>
											{APPLICATION_MESSAGE.CV_SKILL_CATEGORY}
										</Label>
										<Input
											id={`cv-skill-category-${index()}`}
											value={group.category}
											disabled={isBusy()}
											onInput={(event): void => {
												const itemIndex = index();
												const nextValue = event.currentTarget.value;
												setFormState((draft) => {
													const target = draft.skills[itemIndex];
													const hasTarget = !!target;
													if (hasTarget) {
														target.category = nextValue;
													}
												});
											}}
										/>
									</div>
									<div class="flex flex-col gap-2">
										<Label for={`cv-skill-items-${index()}`}>
											{APPLICATION_MESSAGE.CV_SKILL_ITEMS}
										</Label>
										<Input
											id={`cv-skill-items-${index()}`}
											value={group.itemsText}
											disabled={isBusy()}
											onInput={(event): void => {
												const itemIndex = index();
												const nextValue = event.currentTarget.value;
												setFormState((draft) => {
													const target = draft.skills[itemIndex];
													const hasTarget = !!target;
													if (hasTarget) {
														target.itemsText = nextValue;
													}
												});
											}}
										/>
									</div>
									<Guard permissions={[PERMISSION.APPLICATION_UPDATE]}>
										<Button
											type="button"
											variant="ghost"
											size="icon"
											disabled={isBusy()}
											aria-label="Remove skill group"
											onClick={(): void => {
												const itemIndex = index();
												setFormState((draft) => {
													draft.skills.splice(itemIndex, 1);
												});
											}}
										>
											<Trash2 class="size-4 text-muted-foreground hover:text-destructive" />
										</Button>
									</Guard>
								</div>
							)}
						</For>
					</div>

					<div class="flex flex-col gap-3">
						<div class="flex items-center justify-between gap-2">
							<h3 class="text-sm font-medium">
								{APPLICATION_MESSAGE.CV_EXPERIENCES}
							</h3>
							<Guard permissions={[PERMISSION.APPLICATION_UPDATE]}>
								<Button
									type="button"
									variant="outline"
									size="sm"
									disabled={isBusy()}
									onClick={(): void => {
										const emptyExp = createEmptyCvExperience();
										setFormState((draft) => {
											draft.experiences.push(emptyExp);
										});
									}}
								>
									<Plus class="size-4" />
									{APPLICATION_MESSAGE.CV_ADD_EXPERIENCE}
								</Button>
							</Guard>
						</div>
						<For each={formState.experiences}>
							{(experience, index): JSX.Element => (
								<div class="flex flex-col gap-4 rounded-lg border border-border bg-muted/20 p-4">
									<div class="grid gap-3 sm:grid-cols-2">
										<div class="flex flex-col gap-2">
											<Label for={`cv-exp-role-${index()}`}>
												{APPLICATION_MESSAGE.CV_EXP_ROLE}
											</Label>
											<Input
												id={`cv-exp-role-${index()}`}
												value={experience.role}
												disabled={isBusy()}
												onInput={(event): void => {
													const itemIndex = index();
													const nextValue = event.currentTarget.value;
													setFormState((draft) => {
														const target = draft.experiences[itemIndex];
														const hasTarget = !!target;
														if (hasTarget) {
															target.role = nextValue;
														}
													});
												}}
											/>
										</div>
										<div class="flex flex-col gap-2">
											<Label for={`cv-exp-company-${index()}`}>
												{APPLICATION_MESSAGE.CV_EXP_COMPANY}
											</Label>
											<Input
												id={`cv-exp-company-${index()}`}
												value={experience.company}
												disabled={isBusy()}
												onInput={(event): void => {
													const itemIndex = index();
													const nextValue = event.currentTarget.value;
													setFormState((draft) => {
														const target = draft.experiences[itemIndex];
														const hasTarget = !!target;
														if (hasTarget) {
															target.company = nextValue;
														}
													});
												}}
											/>
										</div>
										<div class="flex flex-col gap-2">
											<Label for={`cv-exp-type-${index()}`}>
												{APPLICATION_MESSAGE.CV_EXP_TYPE}
											</Label>
											<Select
												options={APPLICATION_EMPLOYMENT_TYPE_OPTIONS}
												value={experience.employmentType}
												disabled={isBusy()}
												onChange={(next): void => {
													const itemIndex = index();
													const resolvedType = toEmploymentType(next);
													setFormState((draft) => {
														const target = draft.experiences[itemIndex];
														const hasTarget = !!target;
														if (hasTarget) {
															target.employmentType = resolvedType;
														}
													});
												}}
											>
												<SelectTrigger
													id={`cv-exp-type-${index()}`}
													class="w-full"
												/>
												<SelectContent />
											</Select>
										</div>
										<div class="flex flex-col gap-2">
											<Label for={`cv-exp-location-${index()}`}>
												{APPLICATION_MESSAGE.CV_EXP_LOCATION}
											</Label>
											<Input
												id={`cv-exp-location-${index()}`}
												value={experience.location}
												disabled={isBusy()}
												onInput={(event): void => {
													const itemIndex = index();
													const nextValue = event.currentTarget.value;
													setFormState((draft) => {
														const target = draft.experiences[itemIndex];
														const hasTarget = !!target;
														if (hasTarget) {
															target.location = nextValue;
														}
													});
												}}
											/>
										</div>
										<div class="flex flex-col gap-2">
											<Label for={`cv-exp-start-${index()}`}>
												{APPLICATION_MESSAGE.CV_EXP_START}
											</Label>
											<Input
												id={`cv-exp-start-${index()}`}
												value={experience.startDate}
												disabled={isBusy()}
												onInput={(event): void => {
													const itemIndex = index();
													const nextValue = event.currentTarget.value;
													setFormState((draft) => {
														const target = draft.experiences[itemIndex];
														const hasTarget = !!target;
														if (hasTarget) {
															target.startDate = nextValue;
														}
													});
												}}
											/>
										</div>
										<div class="flex flex-col gap-2">
											<Label for={`cv-exp-end-${index()}`}>
												{APPLICATION_MESSAGE.CV_EXP_END}
											</Label>
											<Input
												id={`cv-exp-end-${index()}`}
												value={experience.endDate}
												disabled={isBusy() || experience.isCurrent}
												onInput={(event): void => {
													const itemIndex = index();
													const nextValue = event.currentTarget.value;
													setFormState((draft) => {
														const target = draft.experiences[itemIndex];
														const hasTarget = !!target;
														if (hasTarget) {
															target.endDate = nextValue;
														}
													});
												}}
											/>
										</div>
									</div>
									<div class="flex items-center justify-between gap-3">
										<div class="flex items-center gap-2">
											<Checkbox
												id={`cv-exp-current-${index()}`}
												checked={experience.isCurrent}
												disabled={isBusy()}
												onChange={(checked: boolean): void => {
													const itemIndex = index();
													setFormState((draft) => {
														const target = draft.experiences[itemIndex];
														const hasTarget = !!target;
														if (hasTarget) {
															target.isCurrent = checked;
														}
													});
												}}
											/>
											<Label for={`cv-exp-current-${index()}`}>
												{APPLICATION_MESSAGE.CV_EXP_CURRENT}
											</Label>
										</div>
										<Guard permissions={[PERMISSION.APPLICATION_UPDATE]}>
											<Button
												type="button"
												variant="ghost"
												size="sm"
												disabled={isBusy()}
												onClick={(): void => {
													const itemIndex = index();
													setFormState((draft) => {
														draft.experiences.splice(itemIndex, 1);
													});
												}}
											>
												<Trash2 class="size-4 text-muted-foreground" />
												Remove
											</Button>
										</Guard>
									</div>
									<div class="flex flex-col gap-2">
										<Label for={`cv-exp-bullets-${index()}`}>
											{APPLICATION_MESSAGE.CV_EXP_BULLETS}
										</Label>
										<Textarea
											id={`cv-exp-bullets-${index()}`}
											value={experience.bulletsText}
											disabled={isBusy()}
											onInput={(event): void => {
												const itemIndex = index();
												const nextValue = event.currentTarget.value;
												setFormState((draft) => {
													const target = draft.experiences[itemIndex];
													const hasTarget = !!target;
													if (hasTarget) {
														target.bulletsText = nextValue;
													}
												});
											}}
										/>
									</div>
								</div>
							)}
						</For>
					</div>

					<div class="flex flex-col gap-3">
						<div class="flex items-center justify-between gap-2">
							<h3 class="text-sm font-medium">
								{APPLICATION_MESSAGE.CV_PROJECTS}
							</h3>
							<Guard permissions={[PERMISSION.APPLICATION_UPDATE]}>
								<Button
									type="button"
									variant="outline"
									size="sm"
									disabled={isBusy()}
									onClick={(): void => {
										const emptyProject = createEmptyCvProject();
										setFormState((draft) => {
											draft.projects.push(emptyProject);
										});
									}}
								>
									<Plus class="size-4" />
									{APPLICATION_MESSAGE.CV_ADD_PROJECT}
								</Button>
							</Guard>
						</div>
						<For each={formState.projects}>
							{(project, index): JSX.Element => (
								<div class="flex flex-col gap-4 rounded-lg border border-border bg-muted/20 p-4">
									<div class="grid gap-3 sm:grid-cols-2">
										<div class="flex flex-col gap-2">
											<Label for={`cv-proj-name-${index()}`}>
												{APPLICATION_MESSAGE.CV_PROJECT_NAME}
											</Label>
											<Input
												id={`cv-proj-name-${index()}`}
												value={project.name}
												disabled={isBusy()}
												onInput={(event): void => {
													const itemIndex = index();
													const nextValue = event.currentTarget.value;
													setFormState((draft) => {
														const target = draft.projects[itemIndex];
														const hasTarget = !!target;
														if (hasTarget) {
															target.name = nextValue;
														}
													});
												}}
											/>
										</div>
										<div class="flex flex-col gap-2">
											<Label for={`cv-proj-url-${index()}`}>
												{APPLICATION_MESSAGE.CV_PROJECT_URL}
											</Label>
											<Input
												id={`cv-proj-url-${index()}`}
												value={project.url}
												disabled={isBusy()}
												onInput={(event): void => {
													const itemIndex = index();
													const nextValue = event.currentTarget.value;
													setFormState((draft) => {
														const target = draft.projects[itemIndex];
														const hasTarget = !!target;
														if (hasTarget) {
															target.url = nextValue;
														}
													});
												}}
											/>
										</div>
									</div>
									<div class="flex flex-col gap-2">
										<Label for={`cv-proj-desc-${index()}`}>
											{APPLICATION_MESSAGE.CV_PROJECT_DESCRIPTION}
										</Label>
										<Textarea
											id={`cv-proj-desc-${index()}`}
											value={project.description}
											disabled={isBusy()}
											onInput={(event): void => {
												const itemIndex = index();
												const nextValue = event.currentTarget.value;
												setFormState((draft) => {
													const target = draft.projects[itemIndex];
													const hasTarget = !!target;
													if (hasTarget) {
														target.description = nextValue;
													}
												});
											}}
										/>
									</div>
									<div class="flex flex-col gap-2">
										<Label for={`cv-proj-tech-${index()}`}>
											{APPLICATION_MESSAGE.CV_PROJECT_TECH}
										</Label>
										<Input
											id={`cv-proj-tech-${index()}`}
											value={project.techStackText}
											disabled={isBusy()}
											onInput={(event): void => {
												const itemIndex = index();
												const nextValue = event.currentTarget.value;
												setFormState((draft) => {
													const target = draft.projects[itemIndex];
													const hasTarget = !!target;
													if (hasTarget) {
														target.techStackText = nextValue;
													}
												});
											}}
										/>
									</div>
									<div class="flex flex-col gap-2">
										<Label for={`cv-proj-bullets-${index()}`}>
											{APPLICATION_MESSAGE.CV_PROJECT_BULLETS}
										</Label>
										<Textarea
											id={`cv-proj-bullets-${index()}`}
											value={project.bulletsText}
											disabled={isBusy()}
											onInput={(event): void => {
												const itemIndex = index();
												const nextValue = event.currentTarget.value;
												setFormState((draft) => {
													const target = draft.projects[itemIndex];
													const hasTarget = !!target;
													if (hasTarget) {
														target.bulletsText = nextValue;
													}
												});
											}}
										/>
									</div>
									<Guard permissions={[PERMISSION.APPLICATION_UPDATE]}>
										<div class="flex justify-end">
											<Button
												type="button"
												variant="ghost"
												size="sm"
												disabled={isBusy()}
												onClick={(): void => {
													const itemIndex = index();
													setFormState((draft) => {
														draft.projects.splice(itemIndex, 1);
													});
												}}
											>
												<Trash2 class="size-4 text-muted-foreground" />
												Remove
											</Button>
										</div>
									</Guard>
								</div>
							)}
						</For>
					</div>
				</CardContent>

				<Guard permissions={[PERMISSION.APPLICATION_UPDATE]}>
					<CardFooter class="justify-end gap-2 border-t pt-6">
						<Button
							type="button"
							variant="outline"
							disabled={isBusy()}
							pending={recompileCv.isPending}
							onClick={handleRecompile}
						>
							<RefreshCw class="size-4" />
							{recompileCv.isPending
								? APPLICATION_MESSAGE.CV_RECOMPILING
								: APPLICATION_MESSAGE.CV_RECOMPILE}
						</Button>
						<Button
							type="submit"
							disabled={isBusy()}
							pending={updateCv.isPending}
						>
							<Save class="size-4" />
							{updateCv.isPending
								? APPLICATION_MESSAGE.CV_SAVING
								: APPLICATION_MESSAGE.CV_SAVE}
						</Button>
					</CardFooter>
				</Guard>
			</Card>
		</form>
	);
};

export const ApplicationCvStudio: Component<TApplicationCvStudioProps> = (
	props,
): JSX.Element => {
	const studioKey = (): string | null => {
		const cv = props.application.cv;
		const isCvMissing = !cv;
		if (isCvMissing) {
			return null;
		}
		return `${props.application.id}-${cv.version}`;
	};

	const emptyText = (): string => {
		const isQueued = props.application.status === APPLICATION_STATUS.QUEUED;
		const isProcessing =
			props.application.status === APPLICATION_STATUS.PROCESSING;
		const isPending = isQueued || isProcessing;
		return isPending
			? APPLICATION_MESSAGE.CV_EMPTY_PENDING
			: APPLICATION_MESSAGE.CV_EMPTY_NONE;
	};

	return (
		<Show
			when={studioKey()}
			keyed
			fallback={
				<Card>
					<CardHeader>
						<CardHeading info={APPLICATION_MESSAGE.CV_STUDIO_DESCRIPTION}>
							{APPLICATION_MESSAGE.CV_STUDIO_TITLE}
						</CardHeading>
					</CardHeader>
					<CardContent class="flex items-center gap-3 text-sm text-muted-foreground">
						<FileText class="size-4 shrink-0" />
						<span>{emptyText()}</span>
					</CardContent>
				</Card>
			}
		>
			{(_key): JSX.Element => (
				<Show when={props.application.cv}>
					{(presentCv): JSX.Element => (
						<CvStudioEditor
							applicationId={props.application.id}
							cv={presentCv()}
						/>
					)}
				</Show>
			)}
		</Show>
	);
};
