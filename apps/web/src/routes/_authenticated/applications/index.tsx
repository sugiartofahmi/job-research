import { Guard } from "@app/components/guard/guard";
import { Badge } from "@app/components/ui/badge";
import { Button, buttonVariants } from "@app/components/ui/button";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@app/components/ui/table";
import { formatDateTime, orDash } from "@app/format";
import { PERMISSION } from "@app/permissions";
import {
	applicationListInputSchema,
	type TApplication,
	type TApplicationStatus,
} from "@app/schemas";
import { ArrowRight } from "@lucide/solid";
import { D } from "@mobily/ts-belt";
import type { JSX } from "@solidjs/web";
import { createFileRoute, Link } from "@tanstack/solid-router";
import { type Component, For, Show } from "solid-js";
import { checkRoutePermissions } from "#/libs/auth/route-guard.ts";
import { searchLenient } from "#/libs/table/search-lenient.ts";
import { DataTablePagination } from "#/routes/_authenticated/_components/data-table-pagination.tsx";
import { EmptyState } from "#/routes/_authenticated/_components/empty-state.tsx";
import { ApplicationStatusBadge } from "#/routes/_authenticated/applications/_components/application-status-badge.tsx";
import { ManualApplicationForm } from "#/routes/_authenticated/applications/_components/manual-application-form.tsx";
import {
	APPLICATION_CV_STATUS_LABEL,
	APPLICATION_FILTER_ALL,
	APPLICATION_MESSAGE,
	APPLICATION_STATUS_LABEL,
	APPLICATION_STATUS_LIST,
} from "#/routes/_authenticated/applications/_constants/application-constants.ts";
import {
	applicationListOptions,
	useApplicationList,
} from "#/routes/_authenticated/applications/_hooks/use-applications.ts";
import { formatSalaryRange } from "#/routes/_authenticated/applications/_utils/application-cv-mapper.ts";
import { ListPageSkeleton } from "#/routes/_components/list-page-skeleton.tsx";

const applicationSearchValidate = searchLenient(applicationListInputSchema);

const ApplicationsPage: Component = (): JSX.Element => {
	const search = Route.useSearch();
	const navigate = Route.useNavigate();
	const list = useApplicationList(search);

	const activeStatus = (): string => search().status ?? APPLICATION_FILTER_ALL;

	const setStatusFilter = (
		nextStatus: TApplicationStatus | undefined,
	): void => {
		void navigate({
			search: (prev) => D.merge(prev, { status: nextStatus, page: 1 }),
		});
	};

	const pageCount = (): number => {
		const current = list();
		const computed = Math.ceil(current.total / current.pageSize);
		return Math.max(computed, 1);
	};

	const canPrevious = (): boolean => list().page > 1;
	const canNext = (): boolean => list().page < pageCount();

	const handlePageIndexChange = (nextIndex: number): void => {
		const nextPage = nextIndex + 1;
		void navigate({
			search: (prev) => D.merge(prev, { page: nextPage }),
		});
	};

	const handlePageSizeChange = (nextSize: number): void => {
		void navigate({
			search: (prev) => D.merge(prev, { pageSize: nextSize, page: 1 }),
		});
	};

	const displayTitle = (item: TApplication): string => {
		const trimmed = item.jobTitle.trim();
		const hasTitle = trimmed.length > 0;
		return hasTitle ? trimmed : APPLICATION_MESSAGE.PENDING_TITLE;
	};

	const displayCompany = (item: TApplication): string => {
		const trimmed = item.companyName.trim();
		const hasCompany = trimmed.length > 0;
		return hasCompany ? trimmed : APPLICATION_MESSAGE.PENDING_COMPANY;
	};

	return (
		<div class="flex flex-col gap-6">
			<div class="flex flex-col gap-1">
				<div class="flex items-center gap-3">
					<h1 class="text-xl font-semibold">{APPLICATION_MESSAGE.TITLE}</h1>
					<Badge variant="outline" class="tabular-nums">
						{list().total}
					</Badge>
				</div>
				<p class="text-sm text-muted-foreground">
					{APPLICATION_MESSAGE.DESCRIPTION}
				</p>
			</div>

			<Guard permissions={[PERMISSION.APPLICATION_CREATE]}>
				<ManualApplicationForm />
			</Guard>

			<div class="flex flex-wrap items-center gap-1.5">
				<Button
					type="button"
					size="sm"
					variant={
						activeStatus() === APPLICATION_FILTER_ALL ? "default" : "outline"
					}
					onClick={(): void => setStatusFilter(undefined)}
				>
					{APPLICATION_MESSAGE.FILTER_ALL_LABEL}
				</Button>
				<For each={APPLICATION_STATUS_LIST}>
					{(status): JSX.Element => {
						const isActive = (): boolean => activeStatus() === status;
						return (
							<Button
								type="button"
								size="sm"
								variant={isActive() ? "default" : "outline"}
								onClick={(): void => setStatusFilter(status)}
							>
								{APPLICATION_STATUS_LABEL[status]}
							</Button>
						);
					}}
				</For>
			</div>

			<div class="flex flex-col gap-4">
				<Table>
					<TableHeader>
						<TableRow>
							<TableHead>{APPLICATION_MESSAGE.COLUMN_ROLE}</TableHead>
							<TableHead>{APPLICATION_MESSAGE.COLUMN_SOURCE}</TableHead>
							<TableHead>{APPLICATION_MESSAGE.COLUMN_STATUS}</TableHead>
							<TableHead>{APPLICATION_MESSAGE.COLUMN_SALARY}</TableHead>
							<TableHead>{APPLICATION_MESSAGE.COLUMN_DATE}</TableHead>
							<TableHead class="text-right">
								{APPLICATION_MESSAGE.COLUMN_ACTIONS}
							</TableHead>
						</TableRow>
					</TableHeader>
					<TableBody>
						<For
							each={list().items}
							keyed={(item): string => item.id}
							fallback={
								<TableRow>
									<TableCell colspan={6}>
										<EmptyState message={APPLICATION_MESSAGE.EMPTY} />
									</TableCell>
								</TableRow>
							}
						>
							{(item): JSX.Element => {
								const titleText = (): string => {
									const current = item();
									return displayTitle(current);
								};
								const companyText = (): string => {
									const current = item();
									return displayCompany(current);
								};
								const salary = (): string => {
									const current = item();
									const formatted = formatSalaryRange(
										current.salaryMin,
										current.salaryMax,
										current.salaryCurrency,
									);
									return orDash(formatted);
								};
								const dateText = (): string => {
									const current = item();
									const raw = current.appliedAt ?? current.createdAt;
									return formatDateTime(raw);
								};
								const cvLabel = (): string | null => {
									const cv = item().cv;
									const isCvMissing = !cv;
									if (isCvMissing) {
										return null;
									}
									const label = APPLICATION_CV_STATUS_LABEL[cv.status];
									return `CV: ${label}`;
								};

								return (
									<TableRow
										class="cursor-pointer"
										onClick={(): void => {
											const applicationId = item().id;
											void navigate({
												to: "/applications/$id",
												params: { id: applicationId },
											});
										}}
									>
										<TableCell>
											<div class="flex flex-col gap-0.5">
												<Link
													to="/applications/$id"
													params={{ id: item().id }}
													class="font-medium hover:underline"
													onClick={(event): void => event.stopPropagation()}
												>
													{titleText()}
												</Link>
												<span class="text-xs text-muted-foreground">
													{companyText()}
													<Show when={item().location.trim().length > 0}>
														{" · "}
														{item().location}
													</Show>
												</span>
											</div>
										</TableCell>
										<TableCell>
											<Badge variant="outline" class="capitalize">
												{item().source}
											</Badge>
										</TableCell>
										<TableCell>
											<div class="flex flex-wrap items-center gap-1.5">
												<ApplicationStatusBadge status={item().status} />
												<Show when={cvLabel()}>
													{(label): JSX.Element => (
														<Badge
															variant="outline"
															class="text-xs text-muted-foreground"
														>
															{label()}
														</Badge>
													)}
												</Show>
											</div>
										</TableCell>
										<TableCell class="text-muted-foreground">
											{salary()}
										</TableCell>
										<TableCell class="text-muted-foreground">
											{dateText()}
										</TableCell>
										<TableCell class="text-right">
											<Link
												to="/applications/$id"
												params={{ id: item().id }}
												class={buttonVariants({
													variant: "ghost",
													size: "sm",
												})}
												onClick={(event: MouseEvent): void =>
													event.stopPropagation()
												}
											>
												{APPLICATION_MESSAGE.VIEW_DETAILS}
												<ArrowRight class="size-4" />
											</Link>
										</TableCell>
									</TableRow>
								);
							}}
						</For>
					</TableBody>
				</Table>

				<Show when={list().total > 0}>
					<DataTablePagination
						pageIndex={list().page - 1}
						pageSize={list().pageSize}
						pageCount={pageCount()}
						rowCount={list().total}
						canPrevious={canPrevious()}
						canNext={canNext()}
						onPageIndexChange={handlePageIndexChange}
						onPageSizeChange={handlePageSizeChange}
					/>
				</Show>
			</div>
		</div>
	);
};

const ApplicationsPending: Component = (): JSX.Element => (
	<ListPageSkeleton action toolbar={false} columns={6} />
);

export const Route = createFileRoute("/_authenticated/applications/")({
	validateSearch: applicationSearchValidate,
	beforeLoad: checkRoutePermissions({
		permissions: [PERMISSION.APPLICATION_READ],
	}),
	loaderDeps: ({ search }) => ({ search }),
	loader: ({ context, deps }) => {
		const options = applicationListOptions(deps.search);
		return context.queryClient.ensureQueryData(options);
	},
	component: ApplicationsPage,
	pendingComponent: ApplicationsPending,
});
