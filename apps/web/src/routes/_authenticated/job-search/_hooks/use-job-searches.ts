import type {
	TApplicationBatchCreateOutput,
	TApplicationSelectBatchInput,
	TJobSearch,
	TJobSearchCreateInput,
	TJobSearchList,
} from "@app/schemas";
import type { UseMutationResult } from "@tanstack/solid-query";
import type { Accessor } from "solid-js";
import { orpc } from "#/libs/orpc/client.ts";
import { useProcedureMutation } from "#/libs/orpc/procedure-mutation.ts";
import {
	procedureQueryOptions,
	type TProcedureQueryOptions,
	useLoadedData,
} from "#/libs/orpc/procedure-query.ts";

const jobSearchCreateKeys = (): readonly (readonly unknown[])[] => [
	orpc.jobSearch.key(),
	orpc.credit.key(),
];

const applicationSelectBatchKeys = (): readonly (readonly unknown[])[] => [
	orpc.application.key(),
	orpc.credit.key(),
];

export const jobSearchListOptions = (
	page: number,
	pageSize: number,
): TProcedureQueryOptions<TJobSearchList, Error> =>
	procedureQueryOptions(orpc.jobSearch.list, { page, pageSize });

export const jobSearchGetOptions = (
	id: string,
): TProcedureQueryOptions<TJobSearch, Error> =>
	procedureQueryOptions(orpc.jobSearch.get, { id });

export const useJobSearchList = (
	page: Accessor<number>,
	pageSize: Accessor<number>,
): Accessor<TJobSearchList> =>
	useLoadedData(() => {
		const currentPage = page();
		const currentPageSize = pageSize();
		return jobSearchListOptions(currentPage, currentPageSize);
	});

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
		message: "Job search completed",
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
