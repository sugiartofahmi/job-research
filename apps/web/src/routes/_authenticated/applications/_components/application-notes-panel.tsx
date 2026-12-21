import { Guard } from "@app/components/guard/guard";
import { Badge } from "@app/components/ui/badge";
import { Button } from "@app/components/ui/button";
import { Card, CardContent, CardHeader } from "@app/components/ui/card";
import { CardHeading } from "@app/components/ui/card-heading";
import { Field } from "@app/components/ui/field";
import { Input } from "@app/components/ui/input";
import {
	Select,
	SelectContent,
	SelectTrigger,
} from "@app/components/ui/select";
import { Textarea } from "@app/components/ui/textarea";
import { formatDateTime } from "@app/format";
import { PERMISSION } from "@app/permissions";
import {
	APPLICATION_NOTE_CATEGORY,
	applicationAddNoteInputSchema,
	type TApplicationNote,
	type TApplicationNoteCategory,
} from "@app/schemas";
import { Plus, Trash2 } from "@lucide/solid";
import type { JSX } from "@solidjs/web";
import {
	type Component,
	createSignal,
	createUniqueId,
	For,
	Show,
} from "solid-js";
import { ConfirmDialog } from "#/routes/_authenticated/_components/confirm-dialog.tsx";
import {
	APPLICATION_MESSAGE,
	APPLICATION_NOTE_CATEGORY_LABEL,
	APPLICATION_NOTE_CATEGORY_OPTIONS,
} from "#/routes/_authenticated/applications/_constants/application-constants.ts";
import {
	useApplicationAddNote,
	useApplicationDeleteNote,
} from "#/routes/_authenticated/applications/_hooks/use-applications.ts";

type TApplicationNotesPanelProps = {
	applicationId: string;
	notes: readonly TApplicationNote[];
};

const toNoteCategory = (value: string): TApplicationNoteCategory => {
	const isFeedback = value === APPLICATION_NOTE_CATEGORY.FEEDBACK;
	if (isFeedback) {
		return APPLICATION_NOTE_CATEGORY.FEEDBACK;
	}
	const isStatusChange = value === APPLICATION_NOTE_CATEGORY.STATUS_CHANGE;
	if (isStatusChange) {
		return APPLICATION_NOTE_CATEGORY.STATUS_CHANGE;
	}
	return APPLICATION_NOTE_CATEGORY.NOTE;
};

export const ApplicationNotesPanel: Component<TApplicationNotesPanelProps> = (
	props,
): JSX.Element => {
	const titleFieldId = createUniqueId();
	const categoryFieldId = createUniqueId();
	const contentFieldId = createUniqueId();

	const [title, setTitle] = createSignal("");
	const [category, setCategory] = createSignal<TApplicationNoteCategory>(
		APPLICATION_NOTE_CATEGORY.NOTE,
	);
	const [content, setContent] = createSignal("");
	const [titleError, setTitleError] = createSignal<string | null>(null);
	const [contentError, setContentError] = createSignal<string | null>(null);
	const [pendingDeleteId, setPendingDeleteId] = createSignal<string | null>(
		null,
	);

	const addNote = useApplicationAddNote((): void => {
		setTitle("");
		setCategory(APPLICATION_NOTE_CATEGORY.NOTE);
		setContent("");
		setTitleError(null);
		setContentError(null);
	});

	const deleteNote = useApplicationDeleteNote((): void => {
		setPendingDeleteId(null);
	});

	const handleSubmit = (event: SubmitEvent): void => {
		event.preventDefault();
		const parsed = applicationAddNoteInputSchema.safeParse({
			applicationId: props.applicationId,
			category: category(),
			title: title(),
			content: content(),
		});
		const isInvalid = !parsed.success;
		if (isInvalid) {
			const titleIssue = parsed.error.issues.find(
				(issue) => issue.path[0] === "title",
			);
			const contentIssue = parsed.error.issues.find(
				(issue) => issue.path[0] === "content",
			);
			setTitleError(titleIssue?.message ?? null);
			setContentError(contentIssue?.message ?? null);
			return;
		}
		setTitleError(null);
		setContentError(null);
		addNote.mutate(parsed.data);
	};

	const titleErrors = (): readonly unknown[] => {
		const message = titleError();
		const hasError = !!message;
		return hasError ? [{ message }] : [];
	};

	const contentErrors = (): readonly unknown[] => {
		const message = contentError();
		const hasError = !!message;
		return hasError ? [{ message }] : [];
	};

	const confirmOpen = (): boolean => !!pendingDeleteId();

	const handleConfirmOpenChange = (open: boolean): void => {
		const isClosed = !open;
		if (isClosed) {
			setPendingDeleteId(null);
		}
	};

	const handleConfirmDelete = (): void => {
		const noteId = pendingDeleteId();
		const isNoteMissing = !noteId;
		if (isNoteMissing) {
			return;
		}
		deleteNote.mutate({
			applicationId: props.applicationId,
			noteId,
		});
	};

	return (
		<Card>
			<CardHeader>
				<CardHeading info={APPLICATION_MESSAGE.NOTES_DESCRIPTION}>
					{APPLICATION_MESSAGE.NOTES_TITLE}
				</CardHeading>
			</CardHeader>
			<CardContent class="flex flex-col gap-6">
				<Guard permissions={[PERMISSION.APPLICATION_UPDATE]}>
					<form
						onSubmit={handleSubmit}
						class="flex flex-col gap-4 rounded-lg border border-border bg-muted/20 p-4"
					>
						<div class="grid gap-4 sm:grid-cols-3">
							<Field
								id={titleFieldId}
								label={APPLICATION_MESSAGE.NOTE_TITLE_LABEL}
								errors={titleErrors()}
								class="sm:col-span-2"
							>
								{(control): JSX.Element => (
									<Input
										{...control}
										value={title()}
										placeholder={APPLICATION_MESSAGE.NOTE_TITLE_PLACEHOLDER}
										disabled={addNote.isPending}
										onInput={(event): void => {
											setTitle(event.currentTarget.value);
											const hasError = !!titleError();
											if (hasError) {
												setTitleError(null);
											}
										}}
									/>
								)}
							</Field>
							<Field
								id={categoryFieldId}
								label={APPLICATION_MESSAGE.NOTE_CATEGORY_LABEL}
							>
								{(control): JSX.Element => (
									<Select
										options={APPLICATION_NOTE_CATEGORY_OPTIONS}
										value={category()}
										disabled={addNote.isPending}
										onChange={(next): void => {
											const parsedCategory = toNoteCategory(next);
											setCategory(parsedCategory);
										}}
									>
										<SelectTrigger {...control} class="w-full" />
										<SelectContent />
									</Select>
								)}
							</Field>
						</div>
						<Field
							id={contentFieldId}
							label={APPLICATION_MESSAGE.NOTE_CONTENT_LABEL}
							errors={contentErrors()}
						>
							{(control): JSX.Element => (
								<Textarea
									{...control}
									value={content()}
									placeholder={APPLICATION_MESSAGE.NOTE_CONTENT_PLACEHOLDER}
									disabled={addNote.isPending}
									onInput={(event): void => {
										setContent(event.currentTarget.value);
										const hasError = !!contentError();
										if (hasError) {
											setContentError(null);
										}
									}}
								/>
							)}
						</Field>
						<div class="flex justify-end">
							<Button type="submit" size="sm" pending={addNote.isPending}>
								<Plus class="size-4" />
								{addNote.isPending
									? APPLICATION_MESSAGE.NOTE_ADD_SUBMITTING
									: APPLICATION_MESSAGE.NOTE_ADD_SUBMIT}
							</Button>
						</div>
					</form>
				</Guard>

				<Show
					when={props.notes.length > 0}
					fallback={
						<p class="text-sm text-muted-foreground">
							{APPLICATION_MESSAGE.NOTES_EMPTY}
						</p>
					}
				>
					<div class="flex flex-col gap-3">
						<For each={props.notes} keyed={(note): string => note.id}>
							{(note): JSX.Element => {
								const formattedDate = (): string => {
									const rawDate = note().createdAt;
									return formatDateTime(rawDate);
								};
								const categoryLabel = (): string => {
									const noteCategory = note().category;
									return APPLICATION_NOTE_CATEGORY_LABEL[noteCategory];
								};
								return (
									<div class="flex flex-col gap-2 rounded-lg border border-border bg-card/60 p-4">
										<div class="flex items-start justify-between gap-3">
											<div class="flex flex-wrap items-center gap-2">
												<h4 class="text-sm font-medium">{note().title}</h4>
												<Badge variant="outline">{categoryLabel()}</Badge>
											</div>
											<div class="flex items-center gap-2">
												<span class="text-xs text-muted-foreground">
													{formattedDate()}
												</span>
												<Guard permissions={[PERMISSION.APPLICATION_UPDATE]}>
													<Button
														type="button"
														variant="ghost"
														size="icon-sm"
														aria-label={APPLICATION_MESSAGE.NOTE_DELETE_TITLE}
														disabled={deleteNote.isPending}
														onClick={(): void => {
															const noteId = note().id;
															setPendingDeleteId(noteId);
														}}
													>
														<Trash2 class="size-4 text-muted-foreground hover:text-destructive" />
													</Button>
												</Guard>
											</div>
										</div>
										<p class="whitespace-pre-wrap text-sm text-muted-foreground">
											{note().content}
										</p>
									</div>
								);
							}}
						</For>
					</div>
				</Show>
			</CardContent>
			<ConfirmDialog
				open={confirmOpen()}
				title={APPLICATION_MESSAGE.NOTE_DELETE_TITLE}
				description={APPLICATION_MESSAGE.NOTE_DELETE_DESCRIPTION}
				confirmLabel={APPLICATION_MESSAGE.NOTE_DELETE_ACTION}
				destructive
				onOpenChange={handleConfirmOpenChange}
				onConfirm={handleConfirmDelete}
			/>
		</Card>
	);
};
