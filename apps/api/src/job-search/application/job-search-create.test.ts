import {
	CREDIT_COST,
	CREDIT_INITIAL_BALANCE,
	CREDIT_REFERENCE_TYPE,
	CREDIT_TRANSACTION_CATEGORY,
	CREDIT_TRANSACTION_TYPE,
	JOB_SEARCH_STATUS,
} from "@app/schemas";
import type { ConfirmChannel } from "amqplib";
import { Effect, Layer } from "effect";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
	CreditRepo,
	type TCreditAccountRow,
	type TCreditRepo,
	type TCreditTransactionRow,
} from "#/credit/index.ts";
import { jobSearchCreate } from "#/job-search/application/job-search-create.ts";
import {
	JobSearchRepo,
	type TJobSearchRecord,
	type TJobSearchRepo,
} from "#/job-search/domain/job-search.ts";
import { QUEUE_NAME } from "#/platform/queue/queue-names.ts";
import { QueueService } from "#/platform/queue/rabbitmq.ts";
import { EBadRequest, EConflict, EInternal, EQueue } from "#/shared/errors.ts";

const { mockLoggerError } = vi.hoisted(() => ({
	mockLoggerError: vi.fn(),
}));

vi.mock("#/platform/observability/logger.ts", () => ({
	logger: {
		info: vi.fn(),
		warn: vi.fn(),
		error: mockLoggerError,
		debug: vi.fn(),
	},
}));

const USER_ID = "user-1";
const FIXED_DATE = new Date("2026-03-01T10:00:00.000Z");

type TPublishedMessage = {
	readonly queueName: string;
	readonly payload: unknown;
};

const createDepsLayer = (options?: {
	readonly initialBalance?: number;
	readonly queueShouldFail?: boolean;
	readonly channelShouldFail?: boolean;
}) => {
	let balance = options?.initialBalance ?? CREDIT_INITIAL_BALANCE;
	const transactions: TCreditTransactionRow[] = [];
	const records: TJobSearchRecord[] = [];
	const publishedMessages: TPublishedMessage[] = [];

	const creditRepo: TCreditRepo = {
		findAccountByUserId: (userId) =>
			Effect.sync(() => {
				const isMatch = userId === USER_ID;
				if (!isMatch) {
					return null;
				}
				const account: TCreditAccountRow = {
					id: "credit-1",
					userId: USER_ID,
					balance,
					createdAt: FIXED_DATE,
					updatedAt: FIXED_DATE,
				};
				return account;
			}),
		createAccount: () => {
			const conflictError = new EConflict({ message: "Exists" });
			return Effect.fail(conflictError);
		},
		applyBalanceDelta: (userId, delta) =>
			Effect.sync(() => {
				const isMatch = userId === USER_ID;
				if (!isMatch) {
					return null;
				}
				const nextBalance = balance + delta;
				const isNegative = nextBalance < 0;
				if (isNegative) {
					return null;
				}
				balance = nextBalance;
				return {
					id: "credit-1",
					userId: USER_ID,
					balance,
					createdAt: FIXED_DATE,
					updatedAt: FIXED_DATE,
				};
			}),
		atomicDeductBalance: (userId, amount) =>
			creditRepo.applyBalanceDelta(userId, -amount),
		atomicAddBalance: (userId, amount) =>
			creditRepo.applyBalanceDelta(userId, amount),
		insertTransaction: (input) =>
			Effect.sync(() => {
				const row: TCreditTransactionRow = {
					id: `tx-${transactions.length + 1}`,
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
				transactions.push(row);
				return row;
			}),
		listTransactionsByUserId: () => Effect.succeed({ items: [], total: 0 }),
	};

	const jobSearchRepoImpl: TJobSearchRepo = {
		insert: (input) =>
			Effect.sync(() => {
				const record: TJobSearchRecord = {
					id: input.id,
					userId: input.userId,
					query: input.query,
					location: input.location,
					filters: input.filters,
					results: input.results,
					resultCount: input.resultCount,
					status: input.status,
					errorMessage: input.errorMessage,
					createdAt: FIXED_DATE,
					updatedAt: FIXED_DATE,
				};
				records.push(record);
				return record;
			}),
		findById: (id) =>
			Effect.sync(() => records.find((item) => item.id === id) ?? null),
		findByIdForUser: (id, userId) =>
			Effect.sync(
				() =>
					records.find((item) => item.id === id && item.userId === userId) ??
					null,
			),
		listByUser: () => Effect.succeed({ items: [], total: 0 }),
		markProcessing: () => Effect.succeed(null),
		markCompleted: () => Effect.succeed(null),
		markFailed: (input) =>
			Effect.sync(() => {
				const recordIndex = records.findIndex((item) => item.id === input.id);
				const isMissing = recordIndex < 0;
				if (isMissing) {
					return null;
				}
				const existing = records[recordIndex];
				if (!existing) {
					return null;
				}
				const updated: TJobSearchRecord = {
					...existing,
					status: JOB_SEARCH_STATUS.FAILED,
					errorMessage: input.errorMessage,
					updatedAt: new Date(),
				};
				records[recordIndex] = updated;
				return updated;
			}),
		findByStatusAndUpdatedBefore: () => Effect.succeed([]),
	};

	const fakeChannel = {
		assertQueue: vi
			.fn()
			.mockResolvedValue({ queue: "", messageCount: 0, consumerCount: 0 }),
		sendToQueue: vi.fn(
			(
				queueName: string,
				content: Buffer,
				_options: Record<string, unknown>,
				callback: (error: unknown) => void,
			) => {
				const shouldFail = options?.queueShouldFail === true;
				if (shouldFail) {
					callback(new Error("Broker unavailable"));
					return false;
				}
				const decoded = content.toString("utf8");
				const parsedPayload: unknown = JSON.parse(decoded);
				publishedMessages.push({ queueName, payload: parsedPayload });
				callback(null);
				return true;
			},
		),
	} as unknown as ConfirmChannel;

	const queueService = QueueService.of({
		connection: () =>
			Effect.fail(new EQueue({ cause: new Error("Not implemented") })),
		channel: () => {
			const shouldFail = options?.channelShouldFail === true;
			if (shouldFail) {
				return Effect.fail(new EQueue({ cause: new Error("Channel down") }));
			}
			return Effect.succeed(fakeChannel);
		},
		close: async () => undefined,
	});

	const layer = Layer.mergeAll(
		Layer.succeed(CreditRepo, creditRepo),
		Layer.succeed(JobSearchRepo, JobSearchRepo.of(jobSearchRepoImpl)),
		Layer.succeed(QueueService, queueService),
	);

	return {
		layer,
		getBalance: () => balance,
		records,
		transactions,
		publishedMessages,
	};
};

describe("jobSearchCreate", () => {
	beforeEach(() => {
		mockLoggerError.mockReset();
	});

	it("deducts 1 credit, inserts queued search, and publishes jobSearchId to queue", async () => {
		const deps = createDepsLayer({ initialBalance: 10 });
		const program = jobSearchCreate(USER_ID, {
			query: "backend engineer",
			location: "Jakarta",
		});
		const provided = Effect.provide(program, deps.layer);
		const result = await Effect.runPromise(provided);

		expect(result.status).toBe(JOB_SEARCH_STATUS.QUEUED);
		expect(result.results).toEqual([]);
		expect(result.resultCount).toBe(0);
		expect(result.errorMessage).toBeNull();
		expect(result.query).toBe("backend engineer");
		expect(result.location).toBe("Jakarta");
		expect(result.filters).toEqual({
			country: "id",
			language: "en",
		});
		expect(deps.getBalance()).toBe(10 - CREDIT_COST.SEARCH);
		expect(deps.transactions).toHaveLength(1);
		expect(deps.transactions[0]?.type).toBe(CREDIT_TRANSACTION_TYPE.DEBIT);
		expect(deps.transactions[0]?.category).toBe(
			CREDIT_TRANSACTION_CATEGORY.SEARCH,
		);
		expect(deps.transactions[0]?.referenceType).toBe(
			CREDIT_REFERENCE_TYPE.JOB_SEARCH,
		);
		expect(deps.transactions[0]?.referenceId).toBe(result.id);
		expect(deps.publishedMessages).toEqual([
			{
				queueName: QUEUE_NAME.JOB_SEARCH_PROCESS,
				payload: { jobSearchId: result.id },
			},
		]);
	});

	it("preserves custom country, language, sites, and dateRange filters", async () => {
		const deps = createDepsLayer({ initialBalance: 10 });
		const program = jobSearchCreate(USER_ID, {
			query: "golang engineer",
			filters: {
				sites: ["boards.greenhouse.io"],
				dateRange: "qdr:w",
				country: "sg",
				language: "id",
			},
		});
		const provided = Effect.provide(program, deps.layer);
		const result = await Effect.runPromise(provided);

		expect(result.filters).toEqual({
			sites: ["boards.greenhouse.io"],
			dateRange: "qdr:w",
			country: "sg",
			language: "id",
		});
		expect(result.status).toBe(JOB_SEARCH_STATUS.QUEUED);
	});

	it("keeps EBadRequest for insufficient credits without inserting or publishing", async () => {
		const deps = createDepsLayer({ initialBalance: CREDIT_COST.SEARCH - 1 });
		const program = jobSearchCreate(USER_ID, {
			query: "backend engineer",
		});
		const provided = Effect.provide(program, deps.layer);
		const flipped = Effect.flip(provided);

		const error = await Effect.runPromise(flipped);
		expect(error).toBeInstanceOf(EBadRequest);
		expect(deps.records).toHaveLength(0);
		expect(deps.publishedMessages).toHaveLength(0);
	});

	it("logs, marks failed, refunds credit, and returns EInternal when queue publish fails", async () => {
		const deps = createDepsLayer({ initialBalance: 10, queueShouldFail: true });
		const program = jobSearchCreate(USER_ID, {
			query: "backend engineer",
		});
		const provided = Effect.provide(program, deps.layer);
		const flipped = Effect.flip(provided);

		const error = await Effect.runPromise(flipped);
		expect(error).toBeInstanceOf(EInternal);
		expect(deps.getBalance()).toBe(10);
		expect(deps.records).toHaveLength(1);
		expect(deps.records[0]?.status).toBe(JOB_SEARCH_STATUS.FAILED);
		expect(deps.records[0]?.errorMessage).toBe("Broker unavailable");
		expect(deps.transactions).toHaveLength(2);
		expect(deps.transactions[1]?.type).toBe(CREDIT_TRANSACTION_TYPE.CREDIT);
		expect(deps.transactions[1]?.category).toBe(
			CREDIT_TRANSACTION_CATEGORY.REFUND,
		);
		expect(deps.transactions[1]?.referenceType).toBe(
			CREDIT_REFERENCE_TYPE.JOB_SEARCH,
		);
		expect(mockLoggerError).toHaveBeenCalledTimes(1);
	});
});
