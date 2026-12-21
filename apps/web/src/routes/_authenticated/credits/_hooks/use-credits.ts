import { CREDIT_MESSAGE } from "@app/messages";
import type {
	creditAdjustInputSchema,
	TCreditBalance,
	TCreditTransaction,
	TCreditTransactionsInput,
	TCreditTransactionsList,
} from "@app/schemas";
import { type UseMutationResult, useQuery } from "@tanstack/solid-query";
import { type Accessor, createSignal } from "solid-js";
import type { z } from "zod";
import { orpc } from "#/libs/orpc/client.ts";
import { useProcedureMutation } from "#/libs/orpc/procedure-mutation.ts";
import {
	procedureQueryOptions,
	type TProcedureQueryOptions,
	useLoadedData,
} from "#/libs/orpc/procedure-query.ts";

export const CREDIT_PAGE_SIZE = 20;

const creditKeys = (): readonly (readonly unknown[])[] => [orpc.credit.key()];

export const creditBalanceOptions = (): TProcedureQueryOptions<
	TCreditBalance,
	Error
> => procedureQueryOptions(orpc.credit.balance, {});

export const creditTransactionsOptions = (
	input: TCreditTransactionsInput,
): TProcedureQueryOptions<TCreditTransactionsList, Error> =>
	procedureQueryOptions(orpc.credit.transactions, input);

export const useCreditBalance = (): Accessor<TCreditBalance> =>
	useLoadedData(creditBalanceOptions);

export type TCreditTransactionsController = {
	page: Accessor<number>;
	totalPages: Accessor<number>;
	total: Accessor<number>;
	items: Accessor<readonly TCreditTransaction[]>;
	isPending: Accessor<boolean>;
	isError: Accessor<boolean>;
	errorMessage: Accessor<string>;
	hasPrevious: Accessor<boolean>;
	hasNext: Accessor<boolean>;
	goPrevious: () => void;
	goNext: () => void;
};

export const useCreditTransactions = (): TCreditTransactionsController => {
	const [page, setPage] = createSignal(1);

	const query = useQuery(() => {
		const currentPage = page();
		return creditTransactionsOptions({
			page: currentPage,
			pageSize: CREDIT_PAGE_SIZE,
		});
	});

	const total = (): number => query.data?.total ?? 0;

	const totalPages = (): number => {
		const totalCount = total();
		const calculated = Math.ceil(totalCount / CREDIT_PAGE_SIZE);
		return Math.max(1, calculated);
	};

	const items = (): readonly TCreditTransaction[] => query.data?.items ?? [];
	const isPending = (): boolean => query.isPending;
	const isError = (): boolean => query.isError;
	const errorMessage = (): string => query.error?.message ?? "";
	const hasPrevious = (): boolean => page() > 1;
	const hasNext = (): boolean => page() < totalPages();

	const goPrevious = (): void => {
		const currentPage = page();
		const isFirstPage = currentPage <= 1;
		if (isFirstPage) {
			return;
		}
		setPage(currentPage - 1);
	};

	const goNext = (): void => {
		const currentPage = page();
		const maxPage = totalPages();
		const isLastPage = currentPage >= maxPage;
		if (isLastPage) {
			return;
		}
		setPage(currentPage + 1);
	};

	return {
		page,
		totalPages,
		total,
		items,
		isPending,
		isError,
		errorMessage,
		hasPrevious,
		hasNext,
		goPrevious,
		goNext,
	};
};

export type TCreditAdjustMutationInput = z.input<
	typeof creditAdjustInputSchema
>;

export const useCreditAdjust = (
	onDone?: () => void,
): UseMutationResult<TCreditBalance, Error, TCreditAdjustMutationInput> => {
	const keys = creditKeys();

	return useProcedureMutation(orpc.credit.adjust, {
		message: CREDIT_MESSAGE.ADJUST_SUCCESS,
		invalidates: keys,
		onDone,
	});
};
