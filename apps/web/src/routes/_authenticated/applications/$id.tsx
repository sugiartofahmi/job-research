import { Guard } from "@app/components/guard/guard";
import { FormSkeleton } from "@app/components/skeleton/form-skeleton";
import { Badge } from "@app/components/ui/badge";
import { Button } from "@app/components/ui/button";
import { Card, CardContent, CardHeader } from "@app/components/ui/card";
import { CardHeading } from "@app/components/ui/card-heading";
import {
	Select,
	SelectContent,
	SelectTrigger,
} from "@app/components/ui/select";
import { formatDateTime, orDash } from "@app/format";
import { PERMISSION } from "@app/permissions";
import { APPLICATION_STATUS, type TApplicationStatus } from "@app/schemas";
import { Copy, ExternalLink, Mail, Trash2 } from "@lucide/solid";
import type { JSX } from "@solidjs/web";
import { createFileRoute, useNavigate } from "@tanstack/solid-router";
import { type Component, createSignal, Show } from "solid-js";
import { toast } from "solid-sonner";
import { checkRoutePermissions } from "#/libs/auth/route-guard.ts";
import { ConfirmDialog } from "#/routes/_authenticated/_components/confirm-dialog.tsx";
import { FormPage } from "#/routes/_authenticated/_components/form-page.tsx";
import { ApplicationCvStudio } from "#/routes/_authenticated/applications/_components/application-cv-studio.tsx";
import { ApplicationNotesPanel } from "#/routes/_authenticated/applications/_components/application-notes-panel.tsx";
import { ApplicationStatusBadge } from "#/routes/_authenticated/applications/_components/application-status-badge.tsx";
import {
	APPLICATION_APPLY_TYPE_LABEL,
	APPLICATION_MESSAGE,
	APPLICATION_STATUS_LIST,
	APPLICATION_STATUS_OPTIONS,
} from "#/routes/_authenticated/applications/_constants/application-constants.ts";
import {
	applicationGetOptions,
	applicationNotesOptions,
	useApplicationGet,
	useApplicationNotes,
	useApplicationRemove,
	useApplicationUpdateStatus,
} from "#/routes/_authenticated/applications/_hooks/use-applications.ts";
import { formatSalaryRange } from "#/routes/_authenticated/applications/_utils/application-cv-mapper.ts";
import { FormPageSkeleton } from "#/routes/_components/form-page-skeleton.tsx";

const toApplicationStatus = (value: string): TApplicationStatus | null => {
	const matched = APPLICATION_STATUS_LIST.find((status) => status === value);
	return matched ?? null;
};

const ApplicationDetailPage: Component = (): JSX.Element => {
	const params = Route.useParams();
	const navigate = useNavigate();

	const application = useApplicationGet(() => params().id);
	const notes = useApplicationNotes(() => params().id);
	const [deleteOpen, setDeleteOpen] = createSignal(false);

	const updateStatus = useApplicationUpdateStatus();
	const removeApplication = useApplicationRemove((): void => {
		void navigate({ to: "/applications" });
	});

	const pageTitle = (): string => {
		const current = application();
		const trimmed = current.jobTitle.trim();
		const hasTitle = trimmed.length > 0;
		return hasTitle ? trimmed : APPLICATION_MESSAGE.PENDING_TITLE;
	};

	const salaryText = (): string | null => {
		const current = application();
		return formatSalaryRange(
			current.salaryMin,
			current.salaryMax,
			current.salaryCurrency,
		);
	};

	const handleStatusChange = (nextValue: string): void => {
		const nextStatus = toApplicationStatus(nextValue);
		const isStatusMissing = !nextStatus;
		if (isStatusMissing) {
			return;
		}
		const current = application();
		const isUnchanged = current.status === nextStatus;
		if (isUnchanged) {
			return;
		}
		updateStatus.mutate({
			id: current.id,
			status: nextStatus,
			version: current.version,
		});
	};

	const copyText = async (text: string): Promise<void> => {
		try {
			await navigator.clipboard.writeText(text);
			toast.success(APPLICATION_MESSAGE.COPIED);
		} catch (error) {
			const isErrorInstance = error instanceof Error;
			const message = isErrorInstance
				? error.message
				: APPLICATION_MESSAGE.COPY_FAILED;
			toast.error(message);
		}
	};

	const handleConfirmDelete = (): void => {
		const current = application();
		removeApplication.mutate({ id: current.id });
	};

	const applyTypeLabel = (): string => {
		const applyType = application().applyType;
		return APPLICATION_APPLY_TYPE_LABEL[applyType];
	};

	const createdAtText = (): string => {
		const created = application().createdAt;
		return formatDateTime(created);
	};

	const appliedAtText = (): string | null => {
		const appliedAt = application().appliedAt;
		const isAppliedMissing = !appliedAt;
		if (isAppliedMissing) {
			return null;
		}
		return formatDateTime(appliedAt);
	};

	const hasSubject = (): boolean =>
		application().emailSubject.trim().length > 0;

	const hasBody = (): boolean => application().emailBody.trim().length > 0;

	const hasErrorStatus = (): boolean =>
		application().status === APPLICATION_STATUS.FAILED ||
		!!application().errorMessage;

	const jobSummaryText = (): string => {
		const summary = application().jobSummary;
		const formatted = orDash(summary);
		return formatted === "-" ? APPLICATION_MESSAGE.JOB_SUMMARY_EMPTY : summary;
	};

	const emailSubjectText = (): string => {
		const subject = application().emailSubject;
		return orDash(subject);
	};

	const emailBodyText = (): string => {
		const body = application().emailBody;
		return orDash(body);
	};

	return (
		<FormPage
			parentLabel={APPLICATION_MESSAGE.TITLE}
			parentTo="/applications"
			backLabel={APPLICATION_MESSAGE.BACK}
			title={pageTitle()}
			meta={
				<div class="flex flex-col gap-3">
					<div class="flex flex-wrap items-center justify-between gap-3">
						<dl class="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-muted-foreground">
							<Show when={application().companyName.trim().length > 0}>
								<div class="flex gap-1">
									<dt>Company:</dt>
									<dd class="text-foreground">{application().companyName}</dd>
								</div>
							</Show>
							<Show when={application().location.trim().length > 0}>
								<div class="flex gap-1">
									<dt>Location:</dt>
									<dd>{application().location}</dd>
								</div>
							</Show>
							<Show when={salaryText()}>
								{(salary): JSX.Element => (
									<div class="flex gap-1">
										<dt>Salary:</dt>
										<dd class="text-foreground">{salary()}</dd>
									</div>
								)}
							</Show>
							<div class="flex gap-1">
								<dt>Created:</dt>
								<dd>{createdAtText()}</dd>
							</div>
							<Show when={appliedAtText()}>
								{(applied): JSX.Element => (
									<div class="flex gap-1">
										<dt>Applied:</dt>
										<dd>{applied()}</dd>
									</div>
								)}
							</Show>
						</dl>
						<div class="flex flex-wrap items-center gap-2">
							<Badge variant="outline" class="capitalize">
								{application().source}
							</Badge>
							<ApplicationStatusBadge status={application().status} />
							<Guard permissions={[PERMISSION.APPLICATION_UPDATE]}>
								<Select
									options={APPLICATION_STATUS_OPTIONS}
									value={application().status}
									disabled={updateStatus.isPending}
									onChange={handleStatusChange}
								>
									<SelectTrigger size="sm" class="w-36" />
									<SelectContent />
								</Select>
							</Guard>
							<Guard permissions={[PERMISSION.APPLICATION_DELETE]}>
								<Button
									type="button"
									variant="destructive"
									size="sm"
									pending={removeApplication.isPending}
									onClick={(): void => {
										setDeleteOpen(true);
									}}
								>
									<Trash2 class="size-4" />
									{APPLICATION_MESSAGE.DELETE_ACTION}
								</Button>
							</Guard>
						</div>
					</div>
				</div>
			}
		>
			<div class="flex flex-col gap-6">
				<Show when={hasErrorStatus() && application().errorMessage}>
					{(errorText): JSX.Element => (
						<div class="rounded-lg border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
							{errorText()}
						</div>
					)}
				</Show>

				<Card>
					<CardHeader>
						<CardHeading>{APPLICATION_MESSAGE.JOB_SUMMARY_TITLE}</CardHeading>
					</CardHeader>
					<CardContent class="flex flex-col gap-4">
						<p class="whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">
							{jobSummaryText()}
						</p>
						<dl class="grid gap-4 rounded-lg border border-border bg-muted/20 p-4 text-sm sm:grid-cols-2">
							<div class="flex flex-col gap-1">
								<dt class="text-xs text-muted-foreground">
									{APPLICATION_MESSAGE.APPLY_TYPE_LABEL}
								</dt>
								<dd class="font-medium">{applyTypeLabel()}</dd>
							</div>
							<div class="flex flex-col gap-1">
								<dt class="text-xs text-muted-foreground">
									{APPLICATION_MESSAGE.JOB_URL_LABEL}
								</dt>
								<dd>
									<a
										href={application().jobUrl}
										target="_blank"
										rel="noopener noreferrer"
										class="inline-flex items-center gap-1.5 text-primary hover:underline"
									>
										<span class="truncate">{application().jobUrl}</span>
										<ExternalLink class="size-3.5 shrink-0" />
									</a>
								</dd>
							</div>
							<Show when={application().applyUrl}>
								{(applyUrl): JSX.Element => (
									<div class="flex flex-col gap-1">
										<dt class="text-xs text-muted-foreground">
											{APPLICATION_MESSAGE.APPLY_URL_LABEL}
										</dt>
										<dd>
											<a
												href={applyUrl()}
												target="_blank"
												rel="noopener noreferrer"
												class="inline-flex items-center gap-1.5 text-primary hover:underline"
											>
												<span class="truncate">{applyUrl()}</span>
												<ExternalLink class="size-3.5 shrink-0" />
											</a>
										</dd>
									</div>
								)}
							</Show>
							<Show when={application().emailTo.trim().length > 0}>
								<div class="flex flex-col gap-1">
									<dt class="text-xs text-muted-foreground">
										{APPLICATION_MESSAGE.EMAIL_TO_LABEL}
									</dt>
									<dd>
										<a
											href={`mailto:${application().emailTo}`}
											class="inline-flex items-center gap-1.5 text-primary hover:underline"
										>
											<Mail class="size-3.5 shrink-0" />
											<span>{application().emailTo}</span>
										</a>
									</dd>
								</div>
							</Show>
						</dl>
					</CardContent>
				</Card>

				<Card>
					<CardHeader class="flex flex-row items-center justify-between gap-2">
						<CardHeading>{APPLICATION_MESSAGE.EMAIL_DRAFT_TITLE}</CardHeading>
						<div class="flex items-center gap-2">
							<Button
								type="button"
								variant="outline"
								size="sm"
								disabled={!hasSubject()}
								onClick={(): void => {
									const subject = application().emailSubject;
									void copyText(subject);
								}}
							>
								<Copy class="size-3.5" />
								{APPLICATION_MESSAGE.COPY_SUBJECT}
							</Button>
							<Button
								type="button"
								variant="outline"
								size="sm"
								disabled={!hasBody()}
								onClick={(): void => {
									const body = application().emailBody;
									void copyText(body);
								}}
							>
								<Copy class="size-3.5" />
								{APPLICATION_MESSAGE.COPY_BODY}
							</Button>
						</div>
					</CardHeader>
					<CardContent class="flex flex-col gap-4">
						<div class="flex flex-col gap-1">
							<span class="text-xs text-muted-foreground">
								{APPLICATION_MESSAGE.EMAIL_SUBJECT_LABEL}
							</span>
							<p class="rounded-md border border-border bg-muted/20 px-3 py-2 text-sm font-medium">
								{emailSubjectText()}
							</p>
						</div>
						<div class="flex flex-col gap-1">
							<span class="text-xs text-muted-foreground">
								{APPLICATION_MESSAGE.EMAIL_BODY_LABEL}
							</span>
							<pre class="whitespace-pre-wrap rounded-md border border-border bg-muted/20 px-3 py-2 font-sans text-sm leading-relaxed text-muted-foreground">
								{emailBodyText()}
							</pre>
						</div>
					</CardContent>
				</Card>

				<ApplicationCvStudio application={application()} />

				<ApplicationNotesPanel
					applicationId={application().id}
					notes={notes()}
				/>
			</div>

			<ConfirmDialog
				open={deleteOpen()}
				title={APPLICATION_MESSAGE.DELETE_TITLE}
				description={APPLICATION_MESSAGE.DELETE_DESCRIPTION}
				confirmLabel={APPLICATION_MESSAGE.DELETE_ACTION}
				destructive
				onOpenChange={setDeleteOpen}
				onConfirm={handleConfirmDelete}
			/>
		</FormPage>
	);
};

const ApplicationDetailPending: Component = (): JSX.Element => (
	<FormPageSkeleton>
		<FormSkeleton fields={4} twoColumn />
		<FormSkeleton fields={3} />
	</FormPageSkeleton>
);

export const Route = createFileRoute("/_authenticated/applications/$id")({
	beforeLoad: checkRoutePermissions({
		permissions: [PERMISSION.APPLICATION_READ],
	}),
	loader: ({ context, params }) => {
		const getOptions = applicationGetOptions(params.id);
		const notesOptions = applicationNotesOptions(params.id);
		return Promise.all([
			context.queryClient.ensureQueryData(getOptions),
			context.queryClient.ensureQueryData(notesOptions),
		]);
	},
	component: ApplicationDetailPage,
	pendingComponent: ApplicationDetailPending,
});
