import { Guard } from "@app/components/guard/guard";
import { Badge } from "@app/components/ui/badge";
import { buttonVariants } from "@app/components/ui/button";
import {
	Card,
	CardContent,
	CardHeader,
	CardTitle,
} from "@app/components/ui/card";
import { formatDateTime } from "@app/format";
import { PERMISSION } from "@app/permissions";
import { paginationSchema, type TJobSearch } from "@app/schemas";
import { ArrowRight, MapPin } from "@lucide/solid";
import type { JSX } from "@solidjs/web";
import { createFileRoute, Link, useNavigate } from "@tanstack/solid-router";
import { type Component, For, Show } from "solid-js";
import { checkRoutePermissions } from "#/libs/auth/route-guard.ts";
import { searchLenient } from "#/libs/table/search-lenient.ts";
import { DataTablePagination } from "#/routes/_authenticated/_components/data-table-pagination.tsx";
import { EmptyState } from "#/routes/_authenticated/_components/empty-state.tsx";
import { JobSearchForm } from "#/routes/_authenticated/job-search/_components/job-search-form.tsx";
import { JobSearchStatusBadge } from "#/routes/_authenticated/job-search/_components/job-search-status-badge.tsx";
import {
	jobSearchListOptions,
	jobSearchOptionsQuery,
	useJobSearchList,
} from "#/routes/_authenticated/job-search/_hooks/use-job-searches.ts";
import { ListPageSkeleton } from "#/routes/_components/list-page-skeleton.tsx";

const jobSearchPaginationValidate = searchLenient(paginationSchema);

const routeBeforeLoad = checkRoutePermissions({
	permissions: [PERMISSION.JOB_SEARCH_READ],
});

const JobSearchPage: Component = (): JSX.Element => {
	const search = Route.useSearch();
	const navigate = useNavigate();

	const page = (): number => {
		const currentSearch = search();
		return currentSearch.page;
	};

	const pageSize = (): number => {
		const currentSearch = search();
		return currentSearch.pageSize;
	};

	const list = useJobSearchList(page, pageSize);

	const items = (): readonly TJobSearch[] => {
		const currentList = list();
		return currentList.items;
	};

	const total = (): number => {
		const currentList = list();
		return currentList.total;
	};

	const pageCount = (): number => {
		const totalItems = total();
		const currentPageSize = pageSize();
		const rawCount = Math.ceil(totalItems / currentPageSize);
		return Math.max(1, rawCount);
	};

	const hasItems = (): boolean => items().length > 0;

	const handleCreated = (created: TJobSearch): void => {
		void navigate({
			to: "/job-search/$id",
			params: { id: created.id },
		});
	};

	const handlePageIndexChange = (nextIndex: number): void => {
		void navigate({
			to: "/job-search",
			search: {
				page: nextIndex + 1,
				pageSize: pageSize(),
			},
		});
	};

	const handlePageSizeChange = (nextPageSize: number): void => {
		void navigate({
			to: "/job-search",
			search: {
				page: 1,
				pageSize: nextPageSize,
			},
		});
	};

	return (
		<div class="flex flex-col gap-6">
			<div class="flex items-center justify-between">
				<h1 class="text-xl font-semibold">Job Search</h1>
			</div>

			<Guard permissions={[PERMISSION.JOB_SEARCH_CREATE]}>
				<JobSearchForm onCreated={handleCreated} />
			</Guard>

			<div class="flex flex-col gap-4">
				<h2 class="text-lg font-medium">Search History</h2>
				<Show
					when={hasItems()}
					fallback={
						<EmptyState message="No job searches yet. Run a search above to see results." />
					}
				>
					<div class="flex flex-col gap-3">
						<For each={items()}>
							{(item): JSX.Element => {
								const createdAtLabel = formatDateTime(item.createdAt);
								const sites = item.filters.sites ?? [];
								const hasLocation = !!item.location;
								const hasSites = sites.length > 0;
								const hasDateRange = !!item.filters.dateRange;

								return (
									<Card class="gap-3 py-4 transition-colors hover:border-primary/40">
										<CardHeader class="flex flex-row items-center justify-between gap-4 px-5">
											<div class="flex min-w-0 flex-col gap-1">
												<CardTitle class="truncate text-base">
													<Link
														to="/job-search/$id"
														params={{ id: item.id }}
														class="hover:underline"
													>
														{item.query}
													</Link>
												</CardTitle>
												<div class="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
													<span>{createdAtLabel}</span>
													<Show when={hasLocation}>
														<span class="inline-flex items-center gap-1">
															<MapPin class="size-3" />
															{item.location}
														</span>
													</Show>
												</div>
											</div>
											<div class="flex shrink-0 items-center gap-2">
												<JobSearchStatusBadge status={item.status} />
												<Badge variant="outline">
													{item.resultCount} results
												</Badge>
												<Link
													to="/job-search/$id"
													params={{ id: item.id }}
													class={buttonVariants({
														variant: "outline",
														size: "sm",
													})}
												>
													View Results
													<ArrowRight class="size-4" />
												</Link>
											</div>
										</CardHeader>
										<Show when={hasSites || hasDateRange}>
											<CardContent class="flex flex-wrap items-center gap-2 px-5">
												<Show when={hasDateRange}>
													<Badge variant="outline">
														{item.filters.dateRange}
													</Badge>
												</Show>
												<For each={sites}>
													{(site): JSX.Element => (
														<Badge variant="outline">{site}</Badge>
													)}
												</For>
											</CardContent>
										</Show>
									</Card>
								);
							}}
						</For>
					</div>

					<DataTablePagination
						pageIndex={page() - 1}
						pageSize={pageSize()}
						pageCount={pageCount()}
						rowCount={total()}
						canPrevious={page() > 1}
						canNext={page() < pageCount()}
						onPageIndexChange={handlePageIndexChange}
						onPageSizeChange={handlePageSizeChange}
					/>
				</Show>
			</div>
		</div>
	);
};

const JobSearchPending: Component = (): JSX.Element => (
	<ListPageSkeleton action={false} columns={4} />
);

export const Route = createFileRoute("/_authenticated/job-search/")({
	validateSearch: jobSearchPaginationValidate,
	beforeLoad: routeBeforeLoad,
	loaderDeps: ({ search }) => ({
		page: search.page,
		pageSize: search.pageSize,
	}),
	loader: ({ context, deps }) => {
		const listOptions = jobSearchListOptions(deps.page, deps.pageSize);
		const searchOptions = jobSearchOptionsQuery();
		const listPromise = context.queryClient.ensureQueryData(listOptions);
		const optionsPromise = context.queryClient.ensureQueryData(searchOptions);
		return Promise.all([listPromise, optionsPromise]);
	},
	component: JobSearchPage,
	pendingComponent: JobSearchPending,
});
