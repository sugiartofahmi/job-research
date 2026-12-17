import type { ProcedureUtils } from "@orpc/tanstack-query";
import { renderHook } from "@solidjs/testing-library";
import type { JSX } from "@solidjs/web";
import { QueryClient, QueryClientProvider } from "@tanstack/solid-query";
import { type Accessor, flush } from "solid-js";
import { describe, expect, it, vi } from "vitest";
import {
	procedureQueryOptions,
	useLoadedData,
} from "#/libs/orpc/procedure-query.ts";

type TItem = { id: string; name: string };
type TList = { items: readonly TItem[] };
type TProcedure = ProcedureUtils<Record<never, never>, undefined, TList, Error>;
type TLoaded = {
	data: Accessor<TList>;
	refetchWith: (items: readonly TItem[]) => Promise<void>;
};

const KEY = ["role", "list"];
const ADA: TItem = { id: "1", name: "Ada" };
const GRACE: TItem = { id: "2", name: "Grace" };

const procedureFake = (run: () => Promise<TList>): TProcedure =>
	({
		queryKey: (): readonly unknown[] => KEY,
		queryOptions: (options: Record<string, unknown>) => ({
			...options,
			queryFn: run,
		}),
	}) as unknown as TProcedure;

const renderLoaded = async (items: readonly TItem[]): Promise<TLoaded> => {
	const run = vi.fn(
		async (): Promise<TList> => structuredClone({ items }) as TList,
	);
	const options = procedureQueryOptions(procedureFake(run), undefined);
	const queryClient = new QueryClient({
		defaultOptions: { queries: { staleTime: Number.POSITIVE_INFINITY } },
	});
	await queryClient.prefetchQuery(options);

	const { result } = renderHook(() => useLoadedData(() => options), {
		wrapper: (props): JSX.Element => (
			<QueryClientProvider client={queryClient}>
				{props.children}
			</QueryClientProvider>
		),
	});
	flush();

	return {
		data: result,
		refetchWith: async (next): Promise<void> => {
			run.mockResolvedValue(structuredClone({ items: next }) as TList);
			await queryClient.invalidateQueries({ queryKey: KEY });
			flush();
		},
	};
};

describe("useLoadedData", () => {
	it("hands out a new list when a refetch changes one row", async (): Promise<void> => {
		const { data, refetchWith } = await renderLoaded([ADA, GRACE]);
		const before = data();

		await refetchWith([ADA, { ...GRACE, name: "Hopper" }]);

		await vi.waitFor((): void => {
			expect(data().items[1]?.name).toBe("Hopper");
		});
		expect(data().items).not.toBe(before.items);
	});

	it("keeps the rows that a refetch did not change", async (): Promise<void> => {
		const { data, refetchWith } = await renderLoaded([ADA, GRACE]);
		const before = data();

		await refetchWith([ADA]);

		await vi.waitFor((): void => {
			expect(data().items).toHaveLength(1);
		});
		expect(data().items[0]).toBe(before.items[0]);
	});

	it("stays quiet when a refetch brings the same data", async (): Promise<void> => {
		const { data, refetchWith } = await renderLoaded([ADA]);
		const before = data();

		await refetchWith([ADA]);

		expect(data()).toBe(before);
	});
});
