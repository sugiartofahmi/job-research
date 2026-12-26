import {
	JOB_SEARCH_STATUS,
	type TApplicationBatchCreateOutput,
	type TApplicationSelectBatchInput,
	type TJobSearch,
	type TJobSearchCreateInput,
	type TJobSearchList,
	type TJobSearchOptions,
	type TJobSearchStatus,
} from "@app/schemas";
import type { Query, UseMutationResult } from "@tanstack/solid-query";
import type { Accessor } from "solid-js";
import { orpc } from "#/libs/orpc/client.ts";
import { useProcedureMutation } from "#/libs/orpc/procedure-mutation.ts";
import {
	procedureQueryOptions,
	type TProcedureQueryOptions,
	useLoadedData,
} from "#/libs/orpc/procedure-query.ts";

const JOB_SEARCH_POLL_INTERVAL_MS = 3_000;

const jobSearchCreateKeys = (): readonly (readonly unknown[])[] => [
	orpc.jobSearch.key(),
	orpc.credit.key(),
];

const applicationSelectBatchKeys = (): readonly (readonly unknown[])[] => [
	orpc.application.key(),
	orpc.credit.key(),
];

const isPollingJobSearchStatus = (status: TJobSearchStatus): boolean => {
	const isQueued = status === JOB_SEARCH_STATUS.QUEUED;
	const isProcessing = status === JOB_SEARCH_STATUS.PROCESSING;
	return isQueued || isProcessing;
};

const listPollInterval = (
	query: Query<TJobSearchList, Error, TJobSearchList, readonly unknown[]>,
): number | false => {
	const data = query.state.data;
	const isMissingData = !data;
	if (isMissingData) {
		return false;
	}
	const hasPendingItem = data.items.some((item) =>
		isPollingJobSearchStatus(item.status),
	);
	return hasPendingItem ? JOB_SEARCH_POLL_INTERVAL_MS : false;
};

const detailPollInterval = (
	query: Query<TJobSearch, Error, TJobSearch, readonly unknown[]>,
): number | false => {
	const data = query.state.data;
	const isMissingData = !data;
	if (isMissingData) {
		return false;
	}
	const isPending = isPollingJobSearchStatus(data.status);
	return isPending ? JOB_SEARCH_POLL_INTERVAL_MS : false;
};

export const jobSearchListOptions = (
	page: number,
	pageSize: number,
): TProcedureQueryOptions<TJobSearchList, Error> => {
	const input = { page, pageSize };
	const queryKey = orpc.jobSearch.list.queryKey({ input });
	return orpc.jobSearch.list.queryOptions({
		input,
		queryKey,
		refetchInterval: listPollInterval,
	});
};

export const jobSearchOptionsQuery = (): TProcedureQueryOptions<
	TJobSearchOptions,
	Error
> => procedureQueryOptions(orpc.jobSearch.options, undefined);

export const jobSearchGetOptions = (
	id: string,
): TProcedureQueryOptions<TJobSearch, Error> => {
	const input = { id };
	const queryKey = orpc.jobSearch.get.queryKey({ input });
	return orpc.jobSearch.get.queryOptions({
		input,
		queryKey,
		refetchInterval: detailPollInterval,
	});
};

export const useJobSearchList = (
	page: Accessor<number>,
	pageSize: Accessor<number>,
): Accessor<TJobSearchList> =>
	useLoadedData(() => {
		const currentPage = page();
		const currentPageSize = pageSize();
		return jobSearchListOptions(currentPage, currentPageSize);
	});

export const useJobSearchOptions = (): Accessor<TJobSearchOptions> =>
	useLoadedData(jobSearchOptionsQuery);

export const useJobSearchGet = (id: Accessor<string>): Accessor<TJobSearch> =>
	useLoadedData(() => {
		const currentId = id();
		return jobSearchGetOptions(currentId);
	});

export const useJobSearchCreate = (
	onDone?: () => void,
): UseMutationResult<TJobSearch, Error, TJobSearchCreateInput> => {
	const invalidates = jobSearchCreateKeys();
	return useProcedureMutation(orpc.jobSearch.create, {
		message: "Job search queued",
		invalidates,
		onDone,
	});
};

export const useSelectBatchApplications = (
	onDone?: () => void,
): UseMutationResult<
	TApplicationBatchCreateOutput,
	Error,
	TApplicationSelectBatchInput
> => {
	const invalidates = applicationSelectBatchKeys();
	return useProcedureMutation(orpc.application.selectBatch, {
		message: "Applications queued",
		invalidates,
		onDone,
	});
};
