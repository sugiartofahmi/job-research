import { FormSkeleton } from "@app/components/skeleton/form-skeleton";
import { Card, CardContent } from "@app/components/ui/card";
import { formatDateTime } from "@app/format";
import { PERMISSION } from "@app/permissions";
import { JOB_SEARCH_STATUS, type TJobSearchStatus } from "@app/schemas";
import { CircleX, LoaderCircle } from "@lucide/solid";
import type { JSX } from "@solidjs/web";
import { createFileRoute } from "@tanstack/solid-router";
import { type Component, Show } from "solid-js";
import { checkRoutePermissions } from "#/libs/auth/route-guard.ts";
import { FormPage } from "#/routes/_authenticated/_components/form-page.tsx";
import { JobSearchResults } from "#/routes/_authenticated/job-search/_components/job-search-results.tsx";
import { JobSearchStatusBadge } from "#/routes/_authenticated/job-search/_components/job-search-status-badge.tsx";
import {
	jobSearchGetOptions,
	useJobSearchGet,
} from "#/routes/_authenticated/job-search/_hooks/use-job-searches.ts";
import { FormPageSkeleton } from "#/routes/_components/form-page-skeleton.tsx";

const routeBeforeLoad = checkRoutePermissions({
	permissions: [PERMISSION.JOB_SEARCH_READ],
});

const JobSearchDetailPage: Component = (): JSX.Element => {
	const params = Route.useParams();
	const jobSearch = useJobSearchGet(() => {
		const currentParams = params();
		return currentParams.id;
	});

	const searchQuery = (): string => {
		const current = jobSearch();
		return current.query;
	};

	const searchLocation = (): string | null => {
		const current = jobSearch();
		return current.location;
	};

	const searchStatus = (): TJobSearchStatus => {
		const current = jobSearch();
		return current.status;
	};

	const hasLocation = (): boolean => !!searchLocation();

	const isPendingStatus = (): boolean => {
		const currentStatus = searchStatus();
		const isQueued = currentStatus === JOB_SEARCH_STATUS.QUEUED;
		const isProcessing = currentStatus === JOB_SEARCH_STATUS.PROCESSING;
		return isQueued || isProcessing;
	};

	const isFailedStatus = (): boolean =>
		searchStatus() === JOB_SEARCH_STATUS.FAILED;

	const isCompletedStatus = (): boolean =>
		searchStatus() === JOB_SEARCH_STATUS.COMPLETED;

	const failureMessage = (): string => {
		const current = jobSearch();
		return (
			current.errorMessage ?? "Search failed. Your credit has been refunded."
		);
	};

	const resultCount = (): number => {
		const current = jobSearch();
		return current.resultCount;
	};

	const createdAtLabel = (): string => {
		const current = jobSearch();
		return formatDateTime(current.createdAt);
	};

	return (
		<FormPage
			parentLabel="Job Search"
			parentTo="/job-search"
			backLabel="Back to searches"
			title={searchQuery()}
			meta={
				<div class="flex flex-wrap items-center justify-between gap-3">
					<dl class="flex flex-wrap gap-x-6 gap-y-1 text-xs text-muted-foreground">
						<Show when={hasLocation()}>
							<div class="flex gap-1">
								<dt>Location:</dt>
								<dd>{searchLocation()}</dd>
							</div>
						</Show>
						<div class="flex gap-1">
							<dt>Results:</dt>
							<dd>{resultCount()}</dd>
						</div>
						<div class="flex gap-1">
							<dt>Searched:</dt>
							<dd>{createdAtLabel()}</dd>
						</div>
					</dl>
					<JobSearchStatusBadge status={searchStatus()} />
				</div>
			}
		>
			<Show when={isPendingStatus()}>
				<Card>
					<CardContent class="flex items-center gap-3 py-8">
						<LoaderCircle class="size-5 shrink-0 animate-spin text-sky-400" />
						<div class="flex flex-col gap-1">
							<p class="text-sm font-medium text-foreground">
								Searching job boards via worker...
							</p>
							<p class="text-xs text-muted-foreground">
								Results will appear automatically once the search finishes.
							</p>
						</div>
					</CardContent>
				</Card>
			</Show>
			<Show when={isFailedStatus()}>
				<Card class="border-rose-500/40 bg-rose-500/10">
					<CardContent class="flex items-start gap-3 py-6 text-rose-300">
						<CircleX class="mt-0.5 size-5 shrink-0" />
						<div class="flex flex-col gap-1">
							<p class="text-sm font-medium">Job search failed</p>
							<p class="text-sm">{failureMessage()}</p>
						</div>
					</CardContent>
				</Card>
			</Show>
			<Show when={isCompletedStatus()}>
				<JobSearchResults jobSearch={jobSearch()} />
			</Show>
		</FormPage>
	);
};

const JobSearchDetailPending: Component = (): JSX.Element => (
	<FormPageSkeleton>
		<FormSkeleton fields={4} />
	</FormPageSkeleton>
);

export const Route = createFileRoute("/_authenticated/job-search/$id")({
	beforeLoad: routeBeforeLoad,
	loader: ({ context, params }) => {
		const options = jobSearchGetOptions(params.id);
		return context.queryClient.ensureQueryData(options);
	},
	component: JobSearchDetailPage,
	pendingComponent: JobSearchDetailPending,
});
