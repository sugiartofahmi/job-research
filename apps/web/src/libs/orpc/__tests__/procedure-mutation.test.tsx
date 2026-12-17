import type { ProcedureUtils } from "@orpc/tanstack-query";
import { renderHook } from "@solidjs/testing-library";
import type { JSX } from "@solidjs/web";
import {
	QueryClient,
	QueryClientProvider,
	type UseMutationResult,
} from "@tanstack/solid-query";
import type { ParentComponent } from "solid-js";
import { toast } from "solid-sonner";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
	invalidateKeys,
	useProcedureMutation,
} from "#/libs/orpc/procedure-mutation.ts";

vi.mock("solid-sonner", () => ({
	toast: { success: vi.fn(), error: vi.fn() },
}));

type TInput = { title: string };
type TOutput = { id: string };
type TProcedure = ProcedureUtils<Record<never, never>, TInput, TOutput, Error>;
type TRun = (input: TInput) => Promise<TOutput>;

type TRendered = {
	mutation: UseMutationResult<TOutput, Error, TInput>;
	cleanup: () => void;
};

const CACHED_KEY = ["note", "list"];
const MESSAGE = "Saved.";
const FAILURE = "The note was changed by someone else.";
const INPUT: TInput = { title: "A note" };

const procedureFake = (run: TRun): TProcedure =>
	({
		mutationKey: (): readonly unknown[] => ["note", "create"],
		mutationOptions: (options: Record<string, unknown>) => ({
			...options,
			mutationFn: run,
		}),
	}) as unknown as TProcedure;

const clientWithData = (): QueryClient => {
	const queryClient = new QueryClient();
	queryClient.setQueryData(CACHED_KEY, { items: [] });
	return queryClient;
};

const wrapperFor =
	(queryClient: QueryClient): ParentComponent =>
	(props): JSX.Element => (
		<QueryClientProvider client={queryClient}>
			{props.children}
		</QueryClientProvider>
	);

const renderMutation = (
	queryClient: QueryClient,
	run: TRun,
	onDone?: () => void,
): TRendered => {
	const { result, cleanup } = renderHook(
		() =>
			useProcedureMutation(procedureFake(run), {
				message: MESSAGE,
				invalidates: [CACHED_KEY],
				onDone,
			}),
		{ wrapper: wrapperFor(queryClient) },
	);
	return { mutation: result, cleanup };
};

const isInvalidated = (queryClient: QueryClient): boolean | undefined =>
	queryClient.getQueryState(CACHED_KEY)?.isInvalidated;

afterEach((): void => {
	vi.clearAllMocks();
});

describe("useProcedureMutation", () => {
	it("toasts the message and invalidates the listed keys once the call succeeds", async (): Promise<void> => {
		const queryClient = clientWithData();
		const onDone = vi.fn();
		const { mutation } = renderMutation(
			queryClient,
			async (): Promise<TOutput> => ({ id: "1" }),
			onDone,
		);

		await mutation.mutate(INPUT);

		expect(toast.success).toHaveBeenCalledWith(MESSAGE);
		expect(isInvalidated(queryClient)).toBe(true);
		expect(onDone).toHaveBeenCalledOnce();
	});

	it("does not run the follow-up when the screen is gone", async (): Promise<void> => {
		const onDone = vi.fn();
		const { mutation, cleanup } = renderMutation(
			clientWithData(),
			async (): Promise<TOutput> => ({ id: "1" }),
			onDone,
		);

		const saved = mutation.mutate(INPUT);
		cleanup();
		await saved;

		expect(toast.success).toHaveBeenCalledWith(MESSAGE);
		expect(onDone).not.toHaveBeenCalled();
	});

	it("toasts the error and leaves the cache alone when the call fails", async (): Promise<void> => {
		const queryClient = clientWithData();
		const onDone = vi.fn();
		const { mutation } = renderMutation(
			queryClient,
			async (): Promise<TOutput> => {
				throw new Error(FAILURE);
			},
			onDone,
		);

		void mutation.mutate(INPUT);

		await vi.waitFor((): void => {
			expect(toast.error).toHaveBeenCalledWith(FAILURE);
		});
		expect(isInvalidated(queryClient)).toBe(false);
		expect(onDone).not.toHaveBeenCalled();
	});
});

describe("invalidateKeys", () => {
	it("invalidates every key it is given", async (): Promise<void> => {
		const queryClient = clientWithData();
		const other = ["role", "list"];
		queryClient.setQueryData(other, { items: [] });

		await invalidateKeys(queryClient, [CACHED_KEY, other]);

		expect(isInvalidated(queryClient)).toBe(true);
		expect(queryClient.getQueryState(other)?.isInvalidated).toBe(true);
	});
});
