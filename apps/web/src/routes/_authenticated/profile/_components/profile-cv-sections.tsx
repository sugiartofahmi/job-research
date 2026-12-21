import { Button } from "@app/components/ui/button";
import { Card, CardContent, CardHeader } from "@app/components/ui/card";
import { CardHeading } from "@app/components/ui/card-heading";
import { Checkbox } from "@app/components/ui/checkbox";
import { Input } from "@app/components/ui/input";
import { Label } from "@app/components/ui/label";
import {
	Select,
	SelectContent,
	SelectTrigger,
	type TSelectOption,
} from "@app/components/ui/select";
import { Textarea } from "@app/components/ui/textarea";
import { EMPLOYMENT_TYPE, type TEmploymentType } from "@app/schemas";
import { Plus, Trash2 } from "@lucide/solid";
import type { JSX } from "@solidjs/web";
import { type Component, For, Show, type StoreSetter } from "solid-js";
import {
	createEmptyAward,
	createEmptyCertification,
	createEmptyEducation,
	createEmptyExperience,
	createEmptyProject,
	createEmptySkillGroup,
	type TProfileFormState,
} from "#/routes/_authenticated/profile/_utils/profile-form-mapper.ts";

type TProfileCvSectionsProps = {
	formState: TProfileFormState;
	setFormState: StoreSetter<TProfileFormState>;
	disabled: boolean;
};

const EMPLOYMENT_TYPE_OPTIONS: readonly TSelectOption[] = [
	{ value: EMPLOYMENT_TYPE.FULL_TIME, label: EMPLOYMENT_TYPE.FULL_TIME },
	{ value: EMPLOYMENT_TYPE.CONTRACT, label: EMPLOYMENT_TYPE.CONTRACT },
	{ value: EMPLOYMENT_TYPE.FREELANCE, label: EMPLOYMENT_TYPE.FREELANCE },
	{ value: EMPLOYMENT_TYPE.INTERNSHIP, label: EMPLOYMENT_TYPE.INTERNSHIP },
	{ value: EMPLOYMENT_TYPE.PART_TIME, label: EMPLOYMENT_TYPE.PART_TIME },
];

export const ProfileCvSections: Component<TProfileCvSectionsProps> = (
	props,
): JSX.Element => {
	const updateArrayItem = <TItem,>(
		selectList: (draft: TProfileFormState) => TItem[],
		index: number,
		updater: (item: TItem) => void,
	): void => {
		props.setFormState((draft) => {
			const list = selectList(draft);
			const entry = list[index];
			const hasEntry = !!entry;
			if (hasEntry) {
				updater(entry);
			}
		});
	};

	return (
		<div class="flex flex-col gap-6">
			<Card>
				<CardHeader class="flex flex-row items-center justify-between gap-2">
					<CardHeading>Skills</CardHeading>
					<Show when={!props.disabled}>
						<Button
							type="button"
							variant="outline"
							size="sm"
							onClick={() =>
								props.setFormState((draft) => {
									const emptyItem = createEmptySkillGroup();
									draft.skills.push(emptyItem);
								})
							}
						>
							<Plus />
							Add Skill Group
						</Button>
					</Show>
				</CardHeader>
				<CardContent class="flex flex-col gap-4">
					<Show when={props.formState.skills.length === 0}>
						<p class="text-sm text-muted-foreground">No skill groups added.</p>
					</Show>
					<For each={props.formState.skills}>
						{(skillGroup, index): JSX.Element => (
							<div class="grid gap-3 rounded-lg border p-4 sm:grid-cols-[1fr_2fr_auto] sm:items-end">
								<div class="flex flex-col gap-2">
									<Label for={`skill-category-${index()}`}>Category</Label>
									<Input
										id={`skill-category-${index()}`}
										placeholder="Languages"
										value={skillGroup.category}
										disabled={props.disabled}
										onInput={(event) => {
											const nextValue = event.currentTarget.value;
											updateArrayItem(
												(draft) => draft.skills,
												index(),
												(entry) => {
													entry.category = nextValue;
												},
											);
										}}
									/>
								</div>
								<div class="flex flex-col gap-2">
									<Label for={`skill-items-${index()}`}>
										Skills (comma-separated)
									</Label>
									<Input
										id={`skill-items-${index()}`}
										placeholder="TypeScript, Go, PostgreSQL"
										value={skillGroup.itemsText}
										disabled={props.disabled}
										onInput={(event) => {
											const nextValue = event.currentTarget.value;
											updateArrayItem(
												(draft) => draft.skills,
												index(),
												(entry) => {
													entry.itemsText = nextValue;
												},
											);
										}}
									/>
								</div>
								<Show when={!props.disabled}>
									<Button
										type="button"
										variant="ghost"
										size="icon"
										aria-label="Remove skill group"
										onClick={() =>
											props.setFormState((draft) => {
												draft.skills.splice(index(), 1);
											})
										}
									>
										<Trash2 class="size-4 text-destructive" />
									</Button>
								</Show>
							</div>
						)}
					</For>
				</CardContent>
			</Card>

			<Card>
				<CardHeader class="flex flex-row items-center justify-between gap-2">
					<CardHeading>Experience</CardHeading>
					<Show when={!props.disabled}>
						<Button
							type="button"
							variant="outline"
							size="sm"
							onClick={() =>
								props.setFormState((draft) => {
									const emptyItem = createEmptyExperience();
									draft.experiences.push(emptyItem);
								})
							}
						>
							<Plus />
							Add Experience
						</Button>
					</Show>
				</CardHeader>
				<CardContent class="flex flex-col gap-4">
					<Show when={props.formState.experiences.length === 0}>
						<p class="text-sm text-muted-foreground">No experience added.</p>
					</Show>
					<For each={props.formState.experiences}>
						{(experience, index): JSX.Element => (
							<div class="flex flex-col gap-4 rounded-lg border p-4">
								<div class="flex items-center justify-between">
									<span class="text-sm font-medium">
										Experience #{index() + 1}
									</span>
									<Show when={!props.disabled}>
										<Button
											type="button"
											variant="ghost"
											size="sm"
											onClick={() =>
												props.setFormState((draft) => {
													draft.experiences.splice(index(), 1);
												})
											}
										>
											<Trash2 class="size-4 text-destructive" />
											Remove
										</Button>
									</Show>
								</div>
								<div class="grid gap-4 sm:grid-cols-2">
									<div class="flex flex-col gap-2">
										<Label for={`exp-company-${index()}`}>Company</Label>
										<Input
											id={`exp-company-${index()}`}
											placeholder="Acme Corp"
											value={experience.company}
											disabled={props.disabled}
											onInput={(event) => {
												const nextValue = event.currentTarget.value;
												updateArrayItem(
													(draft) => draft.experiences,
													index(),
													(entry) => {
														entry.company = nextValue;
													},
												);
											}}
										/>
									</div>
									<div class="flex flex-col gap-2">
										<Label for={`exp-role-${index()}`}>Role</Label>
										<Input
											id={`exp-role-${index()}`}
											placeholder="Senior Engineer"
											value={experience.role}
											disabled={props.disabled}
											onInput={(event) => {
												const nextValue = event.currentTarget.value;
												updateArrayItem(
													(draft) => draft.experiences,
													index(),
													(entry) => {
														entry.role = nextValue;
													},
												);
											}}
										/>
									</div>
									<div class="flex flex-col gap-2">
										<Label for={`exp-type-${index()}`}>Employment Type</Label>
										<Select
											options={EMPLOYMENT_TYPE_OPTIONS}
											value={experience.employmentType}
											disabled={props.disabled}
											onChange={(nextValue) =>
												updateArrayItem(
													(draft) => draft.experiences,
													index(),
													(entry) => {
														entry.employmentType = nextValue as TEmploymentType;
													},
												)
											}
										>
											<SelectTrigger
												id={`exp-type-${index()}`}
												class="w-full"
											/>
											<SelectContent />
										</Select>
									</div>
									<div class="flex flex-col gap-2">
										<Label for={`exp-location-${index()}`}>Location</Label>
										<Input
											id={`exp-location-${index()}`}
											placeholder="Remote / Singapore"
											value={experience.location}
											disabled={props.disabled}
											onInput={(event) => {
												const nextValue = event.currentTarget.value;
												updateArrayItem(
													(draft) => draft.experiences,
													index(),
													(entry) => {
														entry.location = nextValue;
													},
												);
											}}
										/>
									</div>
									<div class="flex flex-col gap-2">
										<Label for={`exp-start-${index()}`}>Start Date</Label>
										<Input
											id={`exp-start-${index()}`}
											placeholder="Jan 2022"
											value={experience.startDate}
											disabled={props.disabled}
											onInput={(event) => {
												const nextValue = event.currentTarget.value;
												updateArrayItem(
													(draft) => draft.experiences,
													index(),
													(entry) => {
														entry.startDate = nextValue;
													},
												);
											}}
										/>
									</div>
									<div class="flex flex-col gap-2">
										<Label for={`exp-end-${index()}`}>End Date</Label>
										<Input
											id={`exp-end-${index()}`}
											placeholder="Dec 2024"
											value={experience.endDate}
											disabled={props.disabled || experience.isCurrent}
											onInput={(event) => {
												const nextValue = event.currentTarget.value;
												updateArrayItem(
													(draft) => draft.experiences,
													index(),
													(entry) => {
														entry.endDate = nextValue;
													},
												);
											}}
										/>
									</div>
								</div>
								<div class="flex items-center gap-2">
									<Checkbox
										id={`exp-current-${index()}`}
										checked={experience.isCurrent}
										disabled={props.disabled}
										onChange={(checked) =>
											updateArrayItem(
												(draft) => draft.experiences,
												index(),
												(entry) => {
													entry.isCurrent = checked;
												},
											)
										}
									/>
									<Label for={`exp-current-${index()}`}>
										Currently working here
									</Label>
								</div>
								<div class="flex flex-col gap-2">
									<Label for={`exp-bullets-${index()}`}>
										Highlights (one per line)
									</Label>
									<Textarea
										id={`exp-bullets-${index()}`}
										placeholder="Built distributed job queue..."
										value={experience.bulletsText}
										disabled={props.disabled}
										onInput={(event) => {
											const nextValue = event.currentTarget.value;
											updateArrayItem(
												(draft) => draft.experiences,
												index(),
												(entry) => {
													entry.bulletsText = nextValue;
												},
											);
										}}
									/>
								</div>
							</div>
						)}
					</For>
				</CardContent>
			</Card>

			<Card>
				<CardHeader class="flex flex-row items-center justify-between gap-2">
					<CardHeading>Projects</CardHeading>
					<Show when={!props.disabled}>
						<Button
							type="button"
							variant="outline"
							size="sm"
							onClick={() =>
								props.setFormState((draft) => {
									const emptyItem = createEmptyProject();
									draft.projects.push(emptyItem);
								})
							}
						>
							<Plus />
							Add Project
						</Button>
					</Show>
				</CardHeader>
				<CardContent class="flex flex-col gap-4">
					<Show when={props.formState.projects.length === 0}>
						<p class="text-sm text-muted-foreground">No projects added.</p>
					</Show>
					<For each={props.formState.projects}>
						{(project, index): JSX.Element => (
							<div class="flex flex-col gap-4 rounded-lg border p-4">
								<div class="flex items-center justify-between">
									<span class="text-sm font-medium">
										Project #{index() + 1}
									</span>
									<Show when={!props.disabled}>
										<Button
											type="button"
											variant="ghost"
											size="sm"
											onClick={() =>
												props.setFormState((draft) => {
													draft.projects.splice(index(), 1);
												})
											}
										>
											<Trash2 class="size-4 text-destructive" />
											Remove
										</Button>
									</Show>
								</div>
								<div class="grid gap-4 sm:grid-cols-2">
									<div class="flex flex-col gap-2">
										<Label for={`project-name-${index()}`}>Name</Label>
										<Input
											id={`project-name-${index()}`}
											placeholder="Open Source CLI"
											value={project.name}
											disabled={props.disabled}
											onInput={(event) => {
												const nextValue = event.currentTarget.value;
												updateArrayItem(
													(draft) => draft.projects,
													index(),
													(entry) => {
														entry.name = nextValue;
													},
												);
											}}
										/>
									</div>
									<div class="flex flex-col gap-2">
										<Label for={`project-url-${index()}`}>URL</Label>
										<Input
											id={`project-url-${index()}`}
											placeholder="https://github.com/..."
											value={project.url}
											disabled={props.disabled}
											onInput={(event) => {
												const nextValue = event.currentTarget.value;
												updateArrayItem(
													(draft) => draft.projects,
													index(),
													(entry) => {
														entry.url = nextValue;
													},
												);
											}}
										/>
									</div>
								</div>
								<div class="flex flex-col gap-2">
									<Label for={`project-tech-${index()}`}>
										Tech Stack (comma-separated)
									</Label>
									<Input
										id={`project-tech-${index()}`}
										placeholder="Rust, Tokio, SQLite"
										value={project.techStackText}
										disabled={props.disabled}
										onInput={(event) => {
											const nextValue = event.currentTarget.value;
											updateArrayItem(
												(draft) => draft.projects,
												index(),
												(entry) => {
													entry.techStackText = nextValue;
												},
											);
										}}
									/>
								</div>
								<div class="flex flex-col gap-2">
									<Label for={`project-desc-${index()}`}>Description</Label>
									<Textarea
										id={`project-desc-${index()}`}
										placeholder="Short project summary"
										value={project.description}
										disabled={props.disabled}
										onInput={(event) => {
											const nextValue = event.currentTarget.value;
											updateArrayItem(
												(draft) => draft.projects,
												index(),
												(entry) => {
													entry.description = nextValue;
												},
											);
										}}
									/>
								</div>
								<div class="flex flex-col gap-2">
									<Label for={`project-bullets-${index()}`}>
										Highlights (one per line)
									</Label>
									<Textarea
										id={`project-bullets-${index()}`}
										placeholder="Reduced p95 latency by 40%"
										value={project.bulletsText}
										disabled={props.disabled}
										onInput={(event) => {
											const nextValue = event.currentTarget.value;
											updateArrayItem(
												(draft) => draft.projects,
												index(),
												(entry) => {
													entry.bulletsText = nextValue;
												},
											);
										}}
									/>
								</div>
							</div>
						)}
					</For>
				</CardContent>
			</Card>

			<Card>
				<CardHeader class="flex flex-row items-center justify-between gap-2">
					<CardHeading>Education</CardHeading>
					<Show when={!props.disabled}>
						<Button
							type="button"
							variant="outline"
							size="sm"
							onClick={() =>
								props.setFormState((draft) => {
									const emptyItem = createEmptyEducation();
									draft.education.push(emptyItem);
								})
							}
						>
							<Plus />
							Add Education
						</Button>
					</Show>
				</CardHeader>
				<CardContent class="flex flex-col gap-4">
					<Show when={props.formState.education.length === 0}>
						<p class="text-sm text-muted-foreground">No education added.</p>
					</Show>
					<For each={props.formState.education}>
						{(item, index): JSX.Element => (
							<div class="flex flex-col gap-4 rounded-lg border p-4">
								<div class="flex items-center justify-between">
									<span class="text-sm font-medium">
										Education #{index() + 1}
									</span>
									<Show when={!props.disabled}>
										<Button
											type="button"
											variant="ghost"
											size="sm"
											onClick={() =>
												props.setFormState((draft) => {
													draft.education.splice(index(), 1);
												})
											}
										>
											<Trash2 class="size-4 text-destructive" />
											Remove
										</Button>
									</Show>
								</div>
								<div class="grid gap-4 sm:grid-cols-2">
									<div class="flex flex-col gap-2">
										<Label for={`edu-inst-${index()}`}>Institution</Label>
										<Input
											id={`edu-inst-${index()}`}
											placeholder="University Name"
											value={item.institution}
											disabled={props.disabled}
											onInput={(event) => {
												const nextValue = event.currentTarget.value;
												updateArrayItem(
													(draft) => draft.education,
													index(),
													(entry) => {
														entry.institution = nextValue;
													},
												);
											}}
										/>
									</div>
									<div class="flex flex-col gap-2">
										<Label for={`edu-degree-${index()}`}>Degree</Label>
										<Input
											id={`edu-degree-${index()}`}
											placeholder="B.Sc."
											value={item.degree}
											disabled={props.disabled}
											onInput={(event) => {
												const nextValue = event.currentTarget.value;
												updateArrayItem(
													(draft) => draft.education,
													index(),
													(entry) => {
														entry.degree = nextValue;
													},
												);
											}}
										/>
									</div>
									<div class="flex flex-col gap-2">
										<Label for={`edu-field-${index()}`}>Field of Study</Label>
										<Input
											id={`edu-field-${index()}`}
											placeholder="Computer Science"
											value={item.field}
											disabled={props.disabled}
											onInput={(event) => {
												const nextValue = event.currentTarget.value;
												updateArrayItem(
													(draft) => draft.education,
													index(),
													(entry) => {
														entry.field = nextValue;
													},
												);
											}}
										/>
									</div>
									<div class="flex flex-col gap-2">
										<Label for={`edu-location-${index()}`}>Location</Label>
										<Input
											id={`edu-location-${index()}`}
											placeholder="City, Country"
											value={item.location}
											disabled={props.disabled}
											onInput={(event) => {
												const nextValue = event.currentTarget.value;
												updateArrayItem(
													(draft) => draft.education,
													index(),
													(entry) => {
														entry.location = nextValue;
													},
												);
											}}
										/>
									</div>
									<div class="flex flex-col gap-2">
										<Label for={`edu-start-${index()}`}>Start Date</Label>
										<Input
											id={`edu-start-${index()}`}
											placeholder="2018"
											value={item.startDate}
											disabled={props.disabled}
											onInput={(event) => {
												const nextValue = event.currentTarget.value;
												updateArrayItem(
													(draft) => draft.education,
													index(),
													(entry) => {
														entry.startDate = nextValue;
													},
												);
											}}
										/>
									</div>
									<div class="flex flex-col gap-2">
										<Label for={`edu-end-${index()}`}>End Date</Label>
										<Input
											id={`edu-end-${index()}`}
											placeholder="2022"
											value={item.endDate}
											disabled={props.disabled}
											onInput={(event) => {
												const nextValue = event.currentTarget.value;
												updateArrayItem(
													(draft) => draft.education,
													index(),
													(entry) => {
														entry.endDate = nextValue;
													},
												);
											}}
										/>
									</div>
									<div class="flex flex-col gap-2">
										<Label for={`edu-gpa-${index()}`}>GPA</Label>
										<Input
											id={`edu-gpa-${index()}`}
											placeholder="3.9 / 4.0"
											value={item.gpa}
											disabled={props.disabled}
											onInput={(event) => {
												const nextValue = event.currentTarget.value;
												updateArrayItem(
													(draft) => draft.education,
													index(),
													(entry) => {
														entry.gpa = nextValue;
													},
												);
											}}
										/>
									</div>
									<div class="flex flex-col gap-2">
										<Label for={`edu-notes-${index()}`}>Notes</Label>
										<Input
											id={`edu-notes-${index()}`}
											placeholder="Cum Laude"
											value={item.notes}
											disabled={props.disabled}
											onInput={(event) => {
												const nextValue = event.currentTarget.value;
												updateArrayItem(
													(draft) => draft.education,
													index(),
													(entry) => {
														entry.notes = nextValue;
													},
												);
											}}
										/>
									</div>
								</div>
							</div>
						)}
					</For>
				</CardContent>
			</Card>

			<Card>
				<CardHeader class="flex flex-row items-center justify-between gap-2">
					<CardHeading>Awards</CardHeading>
					<Show when={!props.disabled}>
						<Button
							type="button"
							variant="outline"
							size="sm"
							onClick={() =>
								props.setFormState((draft) => {
									const emptyItem = createEmptyAward();
									draft.awards.push(emptyItem);
								})
							}
						>
							<Plus />
							Add Award
						</Button>
					</Show>
				</CardHeader>
				<CardContent class="flex flex-col gap-4">
					<Show when={props.formState.awards.length === 0}>
						<p class="text-sm text-muted-foreground">No awards added.</p>
					</Show>
					<For each={props.formState.awards}>
						{(award, index): JSX.Element => (
							<div class="flex flex-col gap-4 rounded-lg border p-4">
								<div class="flex items-center justify-between">
									<span class="text-sm font-medium">Award #{index() + 1}</span>
									<Show when={!props.disabled}>
										<Button
											type="button"
											variant="ghost"
											size="sm"
											onClick={() =>
												props.setFormState((draft) => {
													draft.awards.splice(index(), 1);
												})
											}
										>
											<Trash2 class="size-4 text-destructive" />
											Remove
										</Button>
									</Show>
								</div>
								<div class="grid gap-4 sm:grid-cols-3">
									<div class="flex flex-col gap-2">
										<Label for={`award-title-${index()}`}>Title</Label>
										<Input
											id={`award-title-${index()}`}
											placeholder="Best Hackathon Project"
											value={award.title}
											disabled={props.disabled}
											onInput={(event) => {
												const nextValue = event.currentTarget.value;
												updateArrayItem(
													(draft) => draft.awards,
													index(),
													(entry) => {
														entry.title = nextValue;
													},
												);
											}}
										/>
									</div>
									<div class="flex flex-col gap-2">
										<Label for={`award-issuer-${index()}`}>Issuer</Label>
										<Input
											id={`award-issuer-${index()}`}
											placeholder="Organization"
											value={award.issuer}
											disabled={props.disabled}
											onInput={(event) => {
												const nextValue = event.currentTarget.value;
												updateArrayItem(
													(draft) => draft.awards,
													index(),
													(entry) => {
														entry.issuer = nextValue;
													},
												);
											}}
										/>
									</div>
									<div class="flex flex-col gap-2">
										<Label for={`award-date-${index()}`}>Date</Label>
										<Input
											id={`award-date-${index()}`}
											placeholder="2024"
											value={award.date}
											disabled={props.disabled}
											onInput={(event) => {
												const nextValue = event.currentTarget.value;
												updateArrayItem(
													(draft) => draft.awards,
													index(),
													(entry) => {
														entry.date = nextValue;
													},
												);
											}}
										/>
									</div>
								</div>
								<div class="flex flex-col gap-2">
									<Label for={`award-desc-${index()}`}>Description</Label>
									<Textarea
										id={`award-desc-${index()}`}
										placeholder="Optional award details"
										value={award.description}
										disabled={props.disabled}
										onInput={(event) => {
											const nextValue = event.currentTarget.value;
											updateArrayItem(
												(draft) => draft.awards,
												index(),
												(entry) => {
													entry.description = nextValue;
												},
											);
										}}
									/>
								</div>
							</div>
						)}
					</For>
				</CardContent>
			</Card>

			<Card>
				<CardHeader class="flex flex-row items-center justify-between gap-2">
					<CardHeading>Certifications</CardHeading>
					<Show when={!props.disabled}>
						<Button
							type="button"
							variant="outline"
							size="sm"
							onClick={() =>
								props.setFormState((draft) => {
									const emptyItem = createEmptyCertification();
									draft.certifications.push(emptyItem);
								})
							}
						>
							<Plus />
							Add Certification
						</Button>
					</Show>
				</CardHeader>
				<CardContent class="flex flex-col gap-4">
					<Show when={props.formState.certifications.length === 0}>
						<p class="text-sm text-muted-foreground">
							No certifications added.
						</p>
					</Show>
					<For each={props.formState.certifications}>
						{(cert, index): JSX.Element => (
							<div class="flex flex-col gap-4 rounded-lg border p-4">
								<div class="flex items-center justify-between">
									<span class="text-sm font-medium">
										Certification #{index() + 1}
									</span>
									<Show when={!props.disabled}>
										<Button
											type="button"
											variant="ghost"
											size="sm"
											onClick={() =>
												props.setFormState((draft) => {
													draft.certifications.splice(index(), 1);
												})
											}
										>
											<Trash2 class="size-4 text-destructive" />
											Remove
										</Button>
									</Show>
								</div>
								<div class="grid gap-4 sm:grid-cols-2">
									<div class="flex flex-col gap-2">
										<Label for={`cert-name-${index()}`}>Name</Label>
										<Input
											id={`cert-name-${index()}`}
											placeholder="AWS Solutions Architect"
											value={cert.name}
											disabled={props.disabled}
											onInput={(event) => {
												const nextValue = event.currentTarget.value;
												updateArrayItem(
													(draft) => draft.certifications,
													index(),
													(entry) => {
														entry.name = nextValue;
													},
												);
											}}
										/>
									</div>
									<div class="flex flex-col gap-2">
										<Label for={`cert-issuer-${index()}`}>Issuer</Label>
										<Input
											id={`cert-issuer-${index()}`}
											placeholder="Amazon Web Services"
											value={cert.issuer}
											disabled={props.disabled}
											onInput={(event) => {
												const nextValue = event.currentTarget.value;
												updateArrayItem(
													(draft) => draft.certifications,
													index(),
													(entry) => {
														entry.issuer = nextValue;
													},
												);
											}}
										/>
									</div>
									<div class="flex flex-col gap-2">
										<Label for={`cert-date-${index()}`}>Date</Label>
										<Input
											id={`cert-date-${index()}`}
											placeholder="2024"
											value={cert.date}
											disabled={props.disabled}
											onInput={(event) => {
												const nextValue = event.currentTarget.value;
												updateArrayItem(
													(draft) => draft.certifications,
													index(),
													(entry) => {
														entry.date = nextValue;
													},
												);
											}}
										/>
									</div>
									<div class="flex flex-col gap-2">
										<Label for={`cert-url-${index()}`}>Credential URL</Label>
										<Input
											id={`cert-url-${index()}`}
											placeholder="https://..."
											value={cert.url}
											disabled={props.disabled}
											onInput={(event) => {
												const nextValue = event.currentTarget.value;
												updateArrayItem(
													(draft) => draft.certifications,
													index(),
													(entry) => {
														entry.url = nextValue;
													},
												);
											}}
										/>
									</div>
								</div>
							</div>
						)}
					</For>
				</CardContent>
			</Card>
		</div>
	);
};
