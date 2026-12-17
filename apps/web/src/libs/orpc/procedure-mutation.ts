import { A } from "@mobily/ts-belt";
import type { ProcedureUtils } from "@orpc/tanstack-query";
import {
	type QueryClient,
	type QueryKey,
	type UseMutationResult,
	useMutation,
	useQueryClient,
} from "@tanstack/solid-query";
import { getOwner, isDisposed } from "solid-js";
import { toast } from "solid-sonner";
import { toastError } from "#/libs/orpc/toast-error.ts";

type TClientContext = Record<never, never>;

export type TMutationEffect = {
	message: string;
	invalidates: readonly QueryKey[];
	onDone?: () => void;
};

const whileMounted = (run: (() => void) | undefined): (() => void) => {
	const owner = getOwner();

	return (): void =>
		owner !== null && isDisposed(owner) ? undefined : run?.();
};

export const invalidateKeys = async (
	queryClient: QueryClient,
	keys: readonly QueryKey[],
): Promise<void> => {
	await Promise.all(
		A.map(keys, (queryKey) => queryClient.invalidateQueries({ queryKey })),
	);
};

export const useProcedureMutation = <TInput, TOutput, TError extends Error>(
	procedure: ProcedureUtils<TClientContext, TInput, TOutput, TError>,
	effect: TMutationEffect,
): UseMutationResult<TOutput, TError, TInput> => {
	const queryClient = useQueryClient();
	const onDone = whileMounted(effect.onDone);

	return useMutation(() =>
		procedure.mutationOptions({
			mutationKey: procedure.mutationKey(),
			onSuccess: async (): Promise<void> => {
				toast.success(effect.message);
				await invalidateKeys(queryClient, effect.invalidates);
				onDone();
			},
			onError: toastError,
		}),
	);
};
