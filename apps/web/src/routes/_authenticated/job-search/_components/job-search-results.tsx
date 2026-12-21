import { Badge } from "@app/components/ui/badge";
import { Button } from "@app/components/ui/button";
import {
	Card,
	CardContent,
	CardHeader,
	CardTitle,
} from "@app/components/ui/card";
import { Checkbox } from "@app/components/ui/checkbox";
import { Label } from "@app/components/ui/label";
import {
	CREDIT_COST,
	type TJobSearch,
	type TJobSearchResultItem,
} from "@app/schemas";
import { ExternalLink, Layers } from "@lucide/solid";
import { A } from "@mobily/ts-belt";
import type { JSX } from "@solidjs/web";
import { useNavigate } from "@tanstack/solid-router";
import { type Component, createSignal, For, Show } from "solid-js";
import { EmptyState } from "#/routes/_authenticated/_components/empty-state.tsx";
import { useSelectBatchApplications } from "#/routes/_authenticated/job-search/_hooks/use-job-searches.ts";

const MAX_SELECTED_RESULTS = 20;

type TJobSearchResultsProps = {
	jobSearch: TJobSearch;
};

const resultCheckboxId = (position: number): string =>
	`job-search-result-${position}`;

export const JobSearchResults: Component<TJobSearchResultsProps> = (
	props,
): JSX.Element => {
	const navigate = useNavigate();
	const [selectedUrls, setSelectedUrls] = createSignal<readonly string[]>([]);

	const selectBatchMutation = useSelectBatchApplications(() => {
		void navigate({ to: "/applications" as never });
	});

	const results = (): readonly TJobSearchResultItem[] =>
		props.jobSearch.results;

	const selectedCount = (): number => selectedUrls().length;

	const hasSelection = (): boolean => selectedCount() > 0;

	const hasResults = (): boolean => results().length > 0;

	const isMaxReached = (): boolean => selectedCount() >= MAX_SELECTED_RESULTS;

	const isUrlSelected = (url: string): boolean => {
		const currentUrls = selectedUrls();
		return A.includes(currentUrls, url);
	};

	const toggleUrl = (url: string, isChecked: boolean): void => {
		const currentUrls = selectedUrls();
		if (isChecked) {
			const isAlreadySelected = A.includes(currentUrls, url);
			if (isAlreadySelected) {
				return;
			}
			const isLimitReached = currentUrls.length >= MAX_SELECTED_RESULTS;
			if (isLimitReached) {
				return;
			}
			const nextUrls = [...currentUrls, url];
			setSelectedUrls(nextUrls);
			return;
		}
		const filteredUrls = A.filter(
			currentUrls,
			(existingUrl) => existingUrl !== url,
		);
		setSelectedUrls(filteredUrls);
	};

	const handleSelectAll = (): void => {
		const currentResults = results();
		const nextUrls: string[] = [];
		for (const item of currentResults) {
			const isFull = nextUrls.length >= MAX_SELECTED_RESULTS;
			if (isFull) {
				break;
			}
			const isUnique = !A.includes(nextUrls, item.url);
			if (isUnique) {
				nextUrls.push(item.url);
			}
		}
		setSelectedUrls(nextUrls);
	};

	const handleClear = (): void => {
		setSelectedUrls([]);
	};

	const handleQueueSelected = (): void => {
		const currentUrls = selectedUrls();
		const isEmptySelection = currentUrls.length === 0;
		if (isEmptySelection) {
			return;
		}
		selectBatchMutation.mutate({
			jobSearchId: props.jobSearch.id,
			jobUrls: [...currentUrls],
		});
	};

	const queueButtonLabel = (): string => {
		const count = selectedCount();
		const unitCost = CREDIT_COST.APPLICATION_PROCESS;
		return `Queue Selected (${count} x ${unitCost} credits)`;
	};

	return (
		<div class="flex flex-col gap-4">
			<div class="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card/95 px-4 py-3 shadow-xs backdrop-blur">
				<div class="flex flex-wrap items-center gap-2">
					<Button
						type="button"
						variant="outline"
						size="sm"
						disabled={!hasResults() || selectBatchMutation.isPending}
						onClick={handleSelectAll}
					>
						Select All
					</Button>
					<Button
						type="button"
						variant="ghost"
						size="sm"
						disabled={!hasSelection() || selectBatchMutation.isPending}
						onClick={handleClear}
					>
						Clear
					</Button>
					<Badge variant="outline">
						{selectedCount()} / {MAX_SELECTED_RESULTS} selected
					</Badge>
				</div>
				<Button
					type="button"
					size="sm"
					disabled={!hasSelection()}
					pending={selectBatchMutation.isPending}
					onClick={handleQueueSelected}
				>
					<Layers class="size-4" />
					{queueButtonLabel()}
				</Button>
			</div>

			<Show
				when={hasResults()}
				fallback={
					<EmptyState message="No job results found for this search." />
				}
			>
				<div class="flex flex-col gap-3">
					<For each={results()}>
						{(item): JSX.Element => {
							const checkboxId = resultCheckboxId(item.position);
							const checked = (): boolean => isUrlSelected(item.url);
							const isDisabled = (): boolean => isMaxReached() && !checked();

							return (
								<Card class="gap-3 py-4 transition-colors hover:border-primary/40">
									<CardHeader class="flex flex-row items-start gap-3 px-5">
										<Checkbox
											id={checkboxId}
											checked={checked()}
											disabled={isDisabled() || selectBatchMutation.isPending}
											onChange={(nextChecked) =>
												toggleUrl(item.url, nextChecked)
											}
											class="mt-1"
										/>
										<div class="flex min-w-0 flex-1 flex-col gap-1.5">
											<div class="flex flex-wrap items-center justify-between gap-2">
												<Label
													for={checkboxId}
													class="cursor-pointer text-base font-semibold leading-snug"
												>
													{item.title}
												</Label>
												<div class="flex items-center gap-2">
													<Badge variant="outline">{item.domain}</Badge>
													<a
														href={item.url}
														target="_blank"
														rel="noopener noreferrer"
														class="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
													>
														Open
														<ExternalLink class="size-3.5" />
													</a>
												</div>
											</div>
											<CardTitle class="truncate text-xs font-normal text-muted-foreground">
												{item.url}
											</CardTitle>
										</div>
									</CardHeader>
									<Show when={item.snippet.length > 0}>
										<CardContent class="px-5 pl-12">
											<p class="text-sm text-muted-foreground">
												{item.snippet}
											</p>
										</CardContent>
									</Show>
								</Card>
							);
						}}
					</For>
				</div>
			</Show>
		</div>
	);
};
