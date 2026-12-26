import {
	CREDIT_COST,
	CREDIT_REFERENCE_TYPE,
	CREDIT_TRANSACTION_CATEGORY,
	CREDIT_TRANSACTION_TYPE,
	JOB_SEARCH_STATUS,
	type TJobSearchStatus,
} from "@app/schemas";
import { Effect, Layer, ManagedRuntime } from "effect";
import { describe, expect, it, vi } from "vitest";
import {
	CreditRepo,
	type TCreditAccountRow,
	type TCreditRepo,
	type TCreditRepoId,
	type TCreditTransactionRow,
} from "#/credit/index.ts";
import {
	JobSearchRepo,
	type TJobSearchRecord,
	type TJobSearchRepo,
	type TJobSearchRepoId,
} from "#/job-search/domain/job-search.ts";
import {
	jobSearchFailExpiredScheduler,
	type TJobSearchFailExpiredServices,
} from "#/job-search/schedulers/job-search-fail-expired-scheduler.ts";
import { EConflict } from "#/shared/errors.ts";

vi.mock("#/platform/observability/logger.ts", () => ({
	logger: {
		info: vi.fn(),
		warn: vi.fn(),
		error: vi.fn(),
		debug: vi.fn(),
	},
}));

const USER_ID = "user-123";
const STALE_JOB_SEARCH_ID = "11111111-1111-4111-8111-111111111111";
const CREDIT_ID = "44444444-4444-4444-8444-444444444444";
const TRANSACTION_ID = "66666666-6666-4666-8666-666666666666";
const FIXED_DATE = new Date("2026-01-15T10:30:00.000Z");

const createStaleJobSearch = (): TJobSearchRecord => ({
	id: STALE_JOB_SEARCH_ID,
	userId: USER_ID,
	query: "backend engineer",
	location: "Jakarta",
	filters: { country: "id", language: "en" },
	results: [],
	resultCount: 0,
	status: JOB_SEARCH_STATUS.PROCESSING,
	errorMessage: null,
	createdAt: FIXED_DATE,
	updatedAt: FIXED_DATE,
});

describe("jobSearchFailExpiredScheduler", () => {
	it("marks stale processing job searches as failed and refunds credit", async (): Promise<void> => {
		const staleSearch = createStaleJobSearch();
		const state = {
			jobSearches: [staleSearch],
			account: {
				id: CREDIT_ID,
				userId: USER_ID,
				balance: 2,
				createdAt: FIXED_DATE,
				updatedAt: FIXED_DATE,
			} satisfies TCreditAccountRow,
			transactions: [] as TCreditTransactionRow[],
			receivedStatus: null as TJobSearchStatus | null,
			receivedCutoff: null as Date | null,
		};

		const jobSearchRepoImpl: TJobSearchRepo = {
			insert: () => Effect.die("unused"),
			findById: () => Effect.succeed(null),
			findByIdForUser: () => Effect.succeed(null),
			listByUser: () => Effect.succeed({ items: [], total: 0 }),
			markProcessing: () => Effect.succeed(null),
			markCompleted: () => Effect.succeed(null),
			markFailed: (input) =>
				Effect.sync(() => {
					const found = state.jobSearches.find((item) => item.id === input.id);
					const isMissing = !found;
					if (isMissing) {
						return null;
					}
					const updated: TJobSearchRecord = {
						...found,
						status: JOB_SEARCH_STATUS.FAILED,
						errorMessage: input.errorMessage,
						updatedAt: new Date(),
					};
					state.jobSearches = [updated];
					return updated;
				}),
			findByStatusAndUpdatedBefore: (input) =>
				Effect.sync(() => {
					state.receivedStatus = input.status;
					state.receivedCutoff = input.cutoff;
					return state.jobSearches;
				}),
		};

		const creditRepoImpl: TCreditRepo = {
			findAccountByUserId: (userId) =>
				Effect.sync(() => {
					const isMatch = state.account.userId === userId;
					return isMatch ? { ...state.account } : null;
				}),
			createAccount: () => {
				const conflictError = new EConflict({ message: "Already exists" });
				return Effect.fail(conflictError);
			},
			applyBalanceDelta: (userId, delta) =>
				Effect.sync(() => {
					const isDifferentUser = state.account.userId !== userId;
					if (isDifferentUser) {
						return null;
					}
					const updated: TCreditAccountRow = {
						...state.account,
						balance: state.account.balance + delta,
						updatedAt: new Date(),
					};
					state.account = updated;
					return updated;
				}),
			atomicDeductBalance: () => Effect.succeed(null),
			atomicAddBalance: () => Effect.succeed(null),
			insertTransaction: (input) =>
				Effect.sync(() => {
					const row: TCreditTransactionRow = {
						id: TRANSACTION_ID,
						creditId: input.creditId,
						userId: input.userId,
						type: input.type,
						amount: input.amount,
						balanceAfter: input.balanceAfter,
						category: input.category,
						referenceType: input.referenceType ?? null,
						referenceId: input.referenceId ?? null,
						createdBy: input.createdBy ?? null,
						createdAt: FIXED_DATE,
						updatedAt: FIXED_DATE,
					};
					state.transactions.push(row);
					return row;
				}),
			listTransactionsByUserId: () => Effect.succeed({ items: [], total: 0 }),
		};

		const jobSearchLayer: Layer.Layer<TJobSearchRepoId> = Layer.succeed(
			JobSearchRepo,
			JobSearchRepo.of(jobSearchRepoImpl),
		);
		const creditLayer: Layer.Layer<TCreditRepoId> = Layer.succeed(
			CreditRepo,
			CreditRepo.of(creditRepoImpl),
		);
		const layer: Layer.Layer<TJobSearchFailExpiredServices> = Layer.mergeAll(
			jobSearchLayer,
			creditLayer,
		);
		const testRuntime = ManagedRuntime.make(layer);

		const nowMs = Date.parse("2026-01-15T10:40:00.000Z");
		const effect = jobSearchFailExpiredScheduler(nowMs);
		await testRuntime.runPromise(effect);
		await testRuntime.dispose();

		const expectedCutoff = new Date(nowMs - 5 * 60 * 1000);
		expect(state.receivedStatus).toBe(JOB_SEARCH_STATUS.PROCESSING);
		expect(state.receivedCutoff).toEqual(expectedCutoff);
		expect(state.jobSearches[0]?.status).toBe(JOB_SEARCH_STATUS.FAILED);
		expect(state.jobSearches[0]?.errorMessage).toBe("Search timed out");
		expect(state.account.balance).toBe(2 + CREDIT_COST.SEARCH);
		expect(state.transactions).toHaveLength(1);
		expect(state.transactions[0]?.type).toBe(CREDIT_TRANSACTION_TYPE.CREDIT);
		expect(state.transactions[0]?.category).toBe(
			CREDIT_TRANSACTION_CATEGORY.REFUND,
		);
		expect(state.transactions[0]?.referenceType).toBe(
			CREDIT_REFERENCE_TYPE.JOB_SEARCH,
		);
		expect(state.transactions[0]?.referenceId).toBe(STALE_JOB_SEARCH_ID);
	});
});
