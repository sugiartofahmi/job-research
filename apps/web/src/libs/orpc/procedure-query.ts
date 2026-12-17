import type { ProcedureUtils } from "@orpc/tanstack-query";
import {
	type UndefinedInitialDataOptions,
	useQuery,
} from "@tanstack/solid-query";
import { type Accessor, createMemo, deep } from "solid-js";

type TClientContext = Record<never, never>;

export type TProcedureQueryOptions<TOutput, TError> = ReturnType<
	UndefinedInitialDataOptions<TOutput, TError>
>;

export const procedureQueryOptions = <TInput, TOutput, TError>(
	procedure: ProcedureUtils<TClientContext, TInput, TOutput, TError>,
	input: TInput,
): TProcedureQueryOptions<TOutput, TError> =>
	procedure.queryOptions({ input, queryKey: procedure.queryKey({ input }) });

export const useLoadedData = <TOutput, TError>(
	options: Accessor<TProcedureQueryOptions<TOutput, TError>>,
): Accessor<TOutput> => {
	const query = useQuery(options);

	return createMemo((): TOutput => deep(query.data));
};
