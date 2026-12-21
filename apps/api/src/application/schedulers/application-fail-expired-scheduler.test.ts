import {
	APPLICATION_APPLY_TYPE,
	APPLICATION_SOURCE,
	APPLICATION_STATUS,
	CREDIT_COST,
	CREDIT_REFERENCE_TYPE,
	CREDIT_TRANSACTION_CATEGORY,
	CREDIT_TRANSACTION_TYPE,
} from "@app/schemas";
import { Effect, Layer, ManagedRuntime } from "effect";
import { describe, expect, it, vi } from "vitest";
import {
	ApplicationRepo,
	type TApplicationRecord,
	type TApplicationRepo,
	type TApplicationRepoId,
} from "#/application/domain/application.ts";
import {
	applicationFailExpiredScheduler,
	type TApplicationFailExpiredServices,
} from "#/application/schedulers/application-fail-expired-scheduler.ts";
import {
	CreditRepo,
	type TCreditAccountRow,
	type TCreditRepo,
	type TCreditRepoId,
	type TCreditTransactionRow,
} from "#/credit/index.ts";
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
const STALE_APPLICATION_ID = "11111111-1111-4111-8111-111111111111";
const CREDIT_ID = "44444444-4444-4444-8444-444444444444";
const TRANSACTION_ID = "66666666-6666-4666-8666-666666666666";
const FIXED_DATE = new Date("2026-01-15T10:30:00.000Z");

const createStaleApplication = (): TApplicationRecord => ({
	id: STALE_APPLICATION_ID,
	userId: USER_ID,
	jobSearchId: null,
	source: APPLICATION_SOURCE.MANUAL,
	jobUrl: "https://example.com/jobs/1",
	jobTitle: "",
	companyName: "",
	location: "",
	salaryMin: null,
	salaryMax: null,
	salaryCurrency: null,
	jobSummary: "",
	applyType: APPLICATION_APPLY_TYPE.FORM,
	applyUrl: null,
	emailTo: "",
	emailSubject: "",
	emailBody: "",
	status: APPLICATION_STATUS.PROCESSING,
	errorMessage: null,
	appliedAt: null,
	version: 1,
	createdAt: FIXED_DATE,
	updatedAt: FIXED_DATE,
	cv: null,
});

describe("applicationFailExpiredScheduler", () => {
	it("marks stale processing applications as failed and refunds credit", async (): Promise<void> => {
		const staleApp = createStaleApplication();
		const state = {
			applications: [staleApp],
			account: {
				id: CREDIT_ID,
				userId: USER_ID,
				balance: 2,
				createdAt: FIXED_DATE,
				updatedAt: FIXED_DATE,
			} satisfies TCreditAccountRow,
			transactions: [] as TCreditTransactionRow[],
			receivedCutoff: null as Date | null,
		};

		const applicationRepoImpl: TApplicationRepo = {
			create: () => Effect.die("unused"),
			createMany: () => Effect.die("unused"),
			listByUser: () => Effect.succeed({ items: [], total: 0 }),
			listByUserAndStatus: () => Effect.succeed({ items: [], total: 0 }),
			findById: () => Effect.succeed(null),
			findByIdAndUserId: () => Effect.succeed(null),
			updateStatus: () => Effect.succeed(null),
			updateStatusWithVersion: () => Effect.succeed(null),
			upsertCv: () => Effect.die("unused"),
			updateCvPaths: () => Effect.succeed(null),
			updateCvStatus: () => Effect.succeed(null),
			removeByIdAndUserId: () => Effect.succeed(false),
			markProcessing: () => Effect.succeed(null),
			markCompleted: () => Effect.succeed(null),
			markFailed: (id, errorMessage) =>
				Effect.sync(() => {
					const found = state.applications.find((item) => item.id === id);
					const isMissing = !found;
					if (isMissing) {
						return null;
					}
					const updated: TApplicationRecord = {
						...found,
						status: APPLICATION_STATUS.FAILED,
						errorMessage,
						version: found.version + 1,
						updatedAt: new Date(),
					};
					state.applications = [updated];
					return updated;
				}),
			findStaleProcessing: (cutoff) =>
				Effect.sync(() => {
					state.receivedCutoff = cutoff;
					return state.applications;
				}),
			listNotesByApplicationId: () => Effect.succeed([]),
			addNote: () => Effect.die("unused"),
			deleteNoteById: () => Effect.succeed(false),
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

		const appService = ApplicationRepo.of(applicationRepoImpl);
		const appLayer: Layer.Layer<TApplicationRepoId> = Layer.succeed(
			ApplicationRepo,
			appService,
		);
		const creditService = CreditRepo.of(creditRepoImpl);
		const creditLayer: Layer.Layer<TCreditRepoId> = Layer.succeed(
			CreditRepo,
			creditService,
		);
		const layer: Layer.Layer<TApplicationFailExpiredServices> = Layer.mergeAll(
			appLayer,
			creditLayer,
		);
		const testRuntime = ManagedRuntime.make(layer);

		const nowMs = Date.parse("2026-01-15T10:40:00.000Z");
		const effect = applicationFailExpiredScheduler(nowMs);
		await testRuntime.runPromise(effect);
		await testRuntime.dispose();

		const expectedCutoff = new Date(nowMs - 5 * 60 * 1000);
		expect(state.receivedCutoff).toEqual(expectedCutoff);
		expect(state.applications[0]?.status).toBe(APPLICATION_STATUS.FAILED);
		expect(state.applications[0]?.errorMessage).toBe("Processing timed out");
		expect(state.account.balance).toBe(2 + CREDIT_COST.APPLICATION_PROCESS);
		expect(state.transactions).toHaveLength(1);
		expect(state.transactions[0]?.type).toBe(CREDIT_TRANSACTION_TYPE.CREDIT);
		expect(state.transactions[0]?.category).toBe(
			CREDIT_TRANSACTION_CATEGORY.REFUND,
		);
		expect(state.transactions[0]?.referenceType).toBe(
			CREDIT_REFERENCE_TYPE.APPLICATION,
		);
		expect(state.transactions[0]?.referenceId).toBe(STALE_APPLICATION_ID);
	});
});
