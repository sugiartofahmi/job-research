import { FormSkeleton } from "@app/components/skeleton/form-skeleton";
import { formatDateTime } from "@app/format";
import { PERMISSION } from "@app/permissions";
import type { JSX } from "@solidjs/web";
import { createFileRoute } from "@tanstack/solid-router";
import { type Component, Show } from "solid-js";
import { checkRoutePermissions } from "#/libs/auth/route-guard.ts";
import { FormPage } from "#/routes/_authenticated/_components/form-page.tsx";
import { JobSearchResults } from "#/routes/_authenticated/job-search/_components/job-search-results.tsx";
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

	const hasLocation = (): boolean => !!searchLocation();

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
			}
		>
			<JobSearchResults jobSearch={jobSearch()} />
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
