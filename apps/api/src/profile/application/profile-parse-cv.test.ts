import { CREDIT_COST, CREDIT_INITIAL_BALANCE } from "@app/schemas";
import { Effect, Layer } from "effect";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
	CreditRepo,
	type TCreditAccountRow,
	type TCreditRepo,
	type TCreditTransactionRow,
} from "#/credit/index.ts";
import { StorageService } from "#/platform/storage/storage-service.ts";
import { ProfileRepo, type TProfileRecord } from "#/profile/domain/profile.ts";
import { EBadRequest, EConflict, EInternal } from "#/shared/errors.ts";

const { mockEnv, mockLoggerError, mockGenerateStructured } = vi.hoisted(() => ({
	mockEnv: {
		GEMINI_API_KEY: "test-gemini-key",
	},
	mockLoggerError: vi.fn(),
	mockGenerateStructured: vi.fn(),
}));

vi.mock("#/platform/config/env.ts", () => ({
	env: mockEnv,
}));

vi.mock("#/platform/observability/logger.ts", () => ({
	logger: {
		info: vi.fn(),
		warn: vi.fn(),
		error: mockLoggerError,
		debug: vi.fn(),
	},
}));

vi.mock("@app/ai", async (importOriginal) => {
	const actual = await importOriginal<typeof import("@app/ai")>();
	return {
		...actual,
		buildAiProvider: () => ({
			generateStructured: mockGenerateStructured,
		}),
	};
});

const USER_ID = "user-1";
const FIXED_DATE = new Date("2026-03-01T10:00:00.000Z");

const createDepsLayer = (options?: {
	readonly balance?: number;
	readonly storagePutShouldFail?: boolean;
}) => {
	let balance = options?.balance ?? CREDIT_INITIAL_BALANCE;
	const transactions: TCreditTransactionRow[] = [];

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
					id: "tx-1",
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

	const profileRepo = ProfileRepo.of({
		findByUserId: () => Effect.succeed(null),
		upsertByUserId: (_userId, data) =>
			Effect.sync(
				(): TProfileRecord => ({
					id: "profile-1",
					userId: USER_ID,
					...data,
					createdAt: FIXED_DATE,
					updatedAt: FIXED_DATE,
				}),
			),
	});

	const storageService = StorageService.of({
		storage: {
			put: async () => {
				const shouldFail = options?.storagePutShouldFail === true;
				if (shouldFail) {
					throw new Error("S3 bucket unreachable");
				}
			},
			get: async () => null,
			remove: async () => undefined,
			getUrl: async (key) => `https://storage.test/${key}`,
		},
	});

	const layer = Layer.mergeAll(
		Layer.succeed(CreditRepo, creditRepo),
		Layer.succeed(ProfileRepo, profileRepo),
		Layer.succeed(StorageService, storageService),
	);

	return {
		layer,
		getBalance: () => balance,
	};
};

describe("profileParseCv error masking", () => {
	beforeEach(() => {
		mockEnv.GEMINI_API_KEY = "test-gemini-key";
		mockLoggerError.mockReset();
		mockGenerateStructured.mockReset();
	});

	it("returns EInternal and logs when GEMINI_API_KEY is missing", async () => {
		mockEnv.GEMINI_API_KEY = "";
		const { profileParseCv } = await import(
			"#/profile/application/profile-parse-cv.ts"
		);
		const deps = createDepsLayer();
		const program = profileParseCv(USER_ID, "JVBERi0xLjQK");
		const provided = Effect.provide(program, deps.layer);
		const flipped = Effect.flip(provided);

		const error = await Effect.runPromise(flipped);
		expect(error).toBeInstanceOf(EInternal);
		expect(mockLoggerError).toHaveBeenCalledTimes(1);
	});

	it("returns EInternal, logs, and refunds credits when storage upload fails", async () => {
		const { profileParseCv } = await import(
			"#/profile/application/profile-parse-cv.ts"
		);
		const deps = createDepsLayer({
			balance: 10,
			storagePutShouldFail: true,
		});
		const program = profileParseCv(USER_ID, "JVBERi0xLjQK");
		const provided = Effect.provide(program, deps.layer);
		const flipped = Effect.flip(provided);

		const error = await Effect.runPromise(flipped);
		const finalBalance = deps.getBalance();
		expect(error).toBeInstanceOf(EInternal);
		expect(finalBalance).toBe(10);
		expect(mockLoggerError).toHaveBeenCalledTimes(1);
	});

	it("returns EInternal, logs, and refunds credits when Gemini AI returns 503", async () => {
		const geminiError = new Error("Gemini 503 Service Unavailable");
		mockGenerateStructured.mockRejectedValue(geminiError);
		const { profileParseCv } = await import(
			"#/profile/application/profile-parse-cv.ts"
		);
		const deps = createDepsLayer({ balance: 10 });
		const program = profileParseCv(USER_ID, "JVBERi0xLjQK");
		const provided = Effect.provide(program, deps.layer);
		const flipped = Effect.flip(provided);

		const error = await Effect.runPromise(flipped);
		const finalBalance = deps.getBalance();
		expect(error).toBeInstanceOf(EInternal);
		expect(finalBalance).toBe(10);
		expect(mockLoggerError).toHaveBeenCalledTimes(1);
	});

	it("keeps EBadRequest for insufficient credits", async () => {
		const { profileParseCv } = await import(
			"#/profile/application/profile-parse-cv.ts"
		);
		const deps = createDepsLayer({
			balance: CREDIT_COST.PARSE_CV - 1,
		});
		const program = profileParseCv(USER_ID, "JVBERi0xLjQK");
		const provided = Effect.provide(program, deps.layer);
		const flipped = Effect.flip(provided);

		const error = await Effect.runPromise(flipped);
		expect(error).toBeInstanceOf(EBadRequest);
	});
});
