import {
	CREDIT_COST,
	CREDIT_REFERENCE_TYPE,
	CREDIT_TRANSACTION_CATEGORY,
	CREDIT_TRANSACTION_TYPE,
	JOB_SEARCH_STATUS,
	type TJobSearchFilters,
} from "@app/schemas";
import { Effect, Layer, ManagedRuntime } from "effect";
import { beforeEach, describe, expect, it, vi } from "vitest";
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
import type { TJobSearchProcessServices } from "#/job-search/jobs/job-search-process-job.ts";
import { EConflict } from "#/shared/errors.ts";

const { mockEnv, mockLoggerError, mockLoggerInfo, mockSerperSearch } =
	vi.hoisted(() => ({
		mockEnv: {
			SERPER_API_KEY: "test-serper-key",
		},
		mockLoggerError: vi.fn(),
		mockLoggerInfo: vi.fn(),
		mockSerperSearch: vi.fn(),
	}));

vi.mock("#/platform/config/env.ts", () => ({
	env: mockEnv,
}));

vi.mock("#/platform/observability/logger.ts", () => ({
	logger: {
		info: mockLoggerInfo,
		warn: vi.fn(),
		error: mockLoggerError,
		debug: vi.fn(),
	},
}));

vi.mock("@app/serper", async (importOriginal) => {
	const actual = await importOriginal<typeof import("@app/serper")>();
	return {
		...actual,
		createSerperClient: () => ({
			search: mockSerperSearch,
		}),
	};
});

const USER_ID = "user-123";
const JOB_SEARCH_ID = "11111111-1111-4111-8111-111111111111";
const CREDIT_ID = "44444444-4444-4444-8444-444444444444";
const TRANSACTION_ID = "66666666-6666-4666-8666-666666666666";
const FIXED_DATE = new Date("2026-01-15T10:30:00.000Z");

const createSampleJobSearch = (options?: {
	readonly status?: TJobSearchRecord["status"];
	readonly query?: string;
	readonly location?: string | null;
	readonly filters?: TJobSearchFilters;
}): TJobSearchRecord => ({
	id: JOB_SEARCH_ID,
	userId: USER_ID,
	query: options?.query ?? "backend engineer",
	location: options?.location ?? null,
	filters: options?.filters ?? { country: "id", language: "en" },
	results: [],
	resultCount: 0,
	status: options?.status ?? JOB_SEARCH_STATUS.QUEUED,
	errorMessage: null,
	createdAt: FIXED_DATE,
	updatedAt: FIXED_DATE,
});

const createFakeTestHarness = (options?: {
	readonly status?: TJobSearchRecord["status"];
	readonly query?: string;
	readonly location?: string | null;
	readonly filters?: TJobSearchFilters;
	readonly initialBalance?: number;
}) => {
	const state = {
		jobSearch: createSampleJobSearch(options),
		account: {
			id: CREDIT_ID,
			userId: USER_ID,
			balance: options?.initialBalance ?? 4,
			createdAt: FIXED_DATE,
			updatedAt: FIXED_DATE,
		} satisfies TCreditAccountRow,
		transactions: [] as TCreditTransactionRow[],
	};

	const jobSearchRepoImpl: TJobSearchRepo = {
		insert: () => Effect.die("unused"),
		findById: (id) =>
			Effect.sync(() => (state.jobSearch.id === id ? state.jobSearch : null)),
		findByIdForUser: (id, userId) =>
			Effect.sync(() =>
				state.jobSearch.id === id && state.jobSearch.userId === userId
					? state.jobSearch
					: null,
			),
		listByUser: () => Effect.succeed({ items: [], total: 0 }),
		markProcessing: (id) =>
			Effect.sync(() => {
				const isSameId = state.jobSearch.id === id;
				const isQueued = state.jobSearch.status === JOB_SEARCH_STATUS.QUEUED;
				const isClaimable = isSameId && isQueued;
				if (!isClaimable) {
					return null;
				}
				const updated: TJobSearchRecord = {
					...state.jobSearch,
					status: JOB_SEARCH_STATUS.PROCESSING,
					errorMessage: null,
					updatedAt: new Date(),
				};
				state.jobSearch = updated;
				return updated;
			}),
		markCompleted: (input) =>
			Effect.sync(() => {
				const isDifferentId = state.jobSearch.id !== input.id;
				if (isDifferentId) {
					return null;
				}
				const updated: TJobSearchRecord = {
					...state.jobSearch,
					results: [...input.results],
					resultCount: input.resultCount,
					status: JOB_SEARCH_STATUS.COMPLETED,
					errorMessage: null,
					updatedAt: new Date(),
				};
				state.jobSearch = updated;
				return updated;
			}),
		markFailed: (input) =>
			Effect.sync(() => {
				const isDifferentId = state.jobSearch.id !== input.id;
				if (isDifferentId) {
					return null;
				}
				const updated: TJobSearchRecord = {
					...state.jobSearch,
					status: JOB_SEARCH_STATUS.FAILED,
					errorMessage: input.errorMessage,
					updatedAt: new Date(),
				};
				state.jobSearch = updated;
				return updated;
			}),
		findByStatusAndUpdatedBefore: () => Effect.succeed([]),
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
	const layer: Layer.Layer<TJobSearchProcessServices> = Layer.mergeAll(
		jobSearchLayer,
		creditLayer,
	);

	return { layer, state };
};

describe("jobSearchProcessJob", () => {
	beforeEach(() => {
		mockEnv.SERPER_API_KEY = "test-serper-key";
		mockLoggerError.mockReset();
		mockLoggerInfo.mockReset();
		mockSerperSearch.mockReset();
	});

	it("skips processing without refunding when job search cannot be claimed", async () => {
		const harness = createFakeTestHarness({
			status: JOB_SEARCH_STATUS.PROCESSING,
			initialBalance: 4,
		});
		const testRuntime = ManagedRuntime.make(harness.layer);
		const { jobSearchProcessJob } = await import(
			"#/job-search/jobs/job-search-process-job.ts"
		);

		const effect = jobSearchProcessJob(JOB_SEARCH_ID);
		await testRuntime.runPromise(effect);
		await testRuntime.dispose();

		expect(harness.state.jobSearch.status).toBe(JOB_SEARCH_STATUS.PROCESSING);
		expect(harness.state.account.balance).toBe(4);
		expect(harness.state.transactions).toHaveLength(0);
		expect(mockSerperSearch).not.toHaveBeenCalled();
	});

	it("marks failed and refunds credit when SERPER_API_KEY is missing", async () => {
		mockEnv.SERPER_API_KEY = "";
		const harness = createFakeTestHarness({
			status: JOB_SEARCH_STATUS.QUEUED,
			initialBalance: 4,
		});
		const testRuntime = ManagedRuntime.make(harness.layer);
		const { jobSearchProcessJob } = await import(
			"#/job-search/jobs/job-search-process-job.ts"
		);

		const effect = jobSearchProcessJob(JOB_SEARCH_ID);
		await testRuntime.runPromise(effect);
		await testRuntime.dispose();

		expect(harness.state.jobSearch.status).toBe(JOB_SEARCH_STATUS.FAILED);
		expect(harness.state.jobSearch.errorMessage).toBe(
			"Search failed due to a temporary service issue. Your credit has been refunded.",
		);
		expect(harness.state.account.balance).toBe(4 + CREDIT_COST.SEARCH);
		expect(harness.state.transactions).toHaveLength(1);
		expect(harness.state.transactions[0]?.type).toBe(
			CREDIT_TRANSACTION_TYPE.CREDIT,
		);
		expect(harness.state.transactions[0]?.category).toBe(
			CREDIT_TRANSACTION_CATEGORY.REFUND,
		);
		expect(harness.state.transactions[0]?.referenceType).toBe(
			CREDIT_REFERENCE_TYPE.JOB_SEARCH,
		);
		expect(harness.state.transactions[0]?.referenceId).toBe(JOB_SEARCH_ID);
		expect(mockLoggerError).toHaveBeenCalledTimes(1);
		expect(mockSerperSearch).not.toHaveBeenCalled();
	});

	it("marks failed and refunds credit when Serper API fails", async () => {
		mockSerperSearch.mockRejectedValue(new Error("Serper 429 rate limited"));
		const harness = createFakeTestHarness({
			status: JOB_SEARCH_STATUS.QUEUED,
			initialBalance: 4,
		});
		const testRuntime = ManagedRuntime.make(harness.layer);
		const { jobSearchProcessJob } = await import(
			"#/job-search/jobs/job-search-process-job.ts"
		);

		const effect = jobSearchProcessJob(JOB_SEARCH_ID);
		await testRuntime.runPromise(effect);
		await testRuntime.dispose();

		expect(harness.state.jobSearch.status).toBe(JOB_SEARCH_STATUS.FAILED);
		expect(harness.state.jobSearch.errorMessage).toBe(
			"Search failed due to a temporary service issue. Your credit has been refunded.",
		);
		expect(harness.state.account.balance).toBe(4 + CREDIT_COST.SEARCH);
		expect(harness.state.transactions).toHaveLength(1);
		expect(harness.state.transactions[0]?.category).toBe(
			CREDIT_TRANSACTION_CATEGORY.REFUND,
		);
		expect(mockLoggerError).toHaveBeenCalledTimes(1);
	});

	it("applies DEFAULT_JOB_SITES, filters excluded URLs keeping linkedin posts, re-indexes 1..N, and marks completed", async () => {
		mockSerperSearch.mockResolvedValue({
			query: "backend engineer",
			items: [
				{
					position: 1,
					title: "Jane Doe - Backend Engineer",
					url: "https://www.linkedin.com/in/jane-doe",
					domain: "linkedin.com",
					snippet: "Profile page",
				},
				{
					position: 2,
					title: "Senior Backend Engineer at Acme",
					url: "https://www.linkedin.com/jobs/view/123456",
					domain: "linkedin.com",
					snippet: "Great role",
				},
				{
					position: 3,
					title: "Hiring trends 2026",
					url: "https://www.linkedin.com/pulse/hiring-trends-2026",
					domain: "linkedin.com",
					snippet: "Article",
				},
				{
					position: 4,
					title: "We are hiring post",
					url: "https://www.linkedin.com/posts/acme-hiring",
					domain: "linkedin.com",
					snippet: "Post",
				},
				{
					position: 5,
					title: "Acme Company Page",
					url: "https://www.linkedin.com/company/acme",
					domain: "linkedin.com",
					snippet: "Company",
				},
				{
					position: 6,
					title: "Backend Engineer - Glints",
					url: "https://glints.com/opportunities/jobs/backend-engineer",
					domain: "glints.com",
					snippet: "Glints job",
				},
			],
		});

		const harness = createFakeTestHarness({
			status: JOB_SEARCH_STATUS.QUEUED,
			query: "backend engineer",
			location: "Jakarta",
			filters: { country: "id", language: "en" },
			initialBalance: 4,
		});
		const testRuntime = ManagedRuntime.make(harness.layer);
		const { DEFAULT_JOB_SITES, jobSearchProcessJob } = await import(
			"#/job-search/jobs/job-search-process-job.ts"
		);

		const effect = jobSearchProcessJob(JOB_SEARCH_ID);
		await testRuntime.runPromise(effect);
		await testRuntime.dispose();

		expect(mockSerperSearch).toHaveBeenCalledTimes(1);
		expect(mockSerperSearch).toHaveBeenCalledWith({
			query: "backend engineer",
			location: "Jakarta",
			sites: DEFAULT_JOB_SITES,
			dateRange: undefined,
			gl: "id",
			hl: "en",
		});
		expect(harness.state.jobSearch.status).toBe(JOB_SEARCH_STATUS.COMPLETED);
		expect(harness.state.jobSearch.errorMessage).toBeNull();
		expect(harness.state.jobSearch.resultCount).toBe(3);
		expect(harness.state.jobSearch.results).toEqual([
			{
				position: 1,
				title: "Senior Backend Engineer at Acme",
				url: "https://www.linkedin.com/jobs/view/123456",
				domain: "linkedin.com",
				snippet: "Great role",
			},
			{
				position: 2,
				title: "We are hiring post",
				url: "https://www.linkedin.com/posts/acme-hiring",
				domain: "linkedin.com",
				snippet: "Post",
			},
			{
				position: 3,
				title: "Backend Engineer - Glints",
				url: "https://glints.com/opportunities/jobs/backend-engineer",
				domain: "glints.com",
				snippet: "Glints job",
			},
		]);
		expect(harness.state.account.balance).toBe(4);
		expect(harness.state.transactions).toHaveLength(0);
	});

	it("passes custom sites, dateRange, country, and language filters to Serper", async () => {
		mockSerperSearch.mockResolvedValue({
			query: "golang engineer",
			items: [
				{
					position: 1,
					title: "Golang Engineer",
					url: "https://boards.greenhouse.io/acme/jobs/1",
					domain: "boards.greenhouse.io",
					snippet: "Job description",
				},
			],
		});

		const harness = createFakeTestHarness({
			status: JOB_SEARCH_STATUS.QUEUED,
			query: "golang engineer",
			filters: {
				sites: ["boards.greenhouse.io"],
				dateRange: "qdr:w",
				country: "sg",
				language: "id",
			},
			initialBalance: 4,
		});
		const testRuntime = ManagedRuntime.make(harness.layer);
		const { jobSearchProcessJob } = await import(
			"#/job-search/jobs/job-search-process-job.ts"
		);

		const effect = jobSearchProcessJob(JOB_SEARCH_ID);
		await testRuntime.runPromise(effect);
		await testRuntime.dispose();

		expect(mockSerperSearch).toHaveBeenCalledWith({
			query: "golang engineer",
			location: undefined,
			sites: ["boards.greenhouse.io"],
			dateRange: "qdr:w",
			gl: "sg",
			hl: "id",
		});
		expect(harness.state.jobSearch.status).toBe(JOB_SEARCH_STATUS.COMPLETED);
		expect(harness.state.jobSearch.resultCount).toBe(1);
	});
});
