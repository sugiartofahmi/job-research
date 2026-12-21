import {
	CREDIT_INITIAL_BALANCE,
	CREDIT_REFERENCE_TYPE,
	CREDIT_TRANSACTION_CATEGORY,
	CREDIT_TRANSACTION_TYPE,
} from "@app/schemas";
import { Effect, Layer } from "effect";
import { describe, expect, it, vi } from "vitest";
import { creditAdjust } from "#/credit/application/credit-adjust.ts";
import { creditBalanceGet } from "#/credit/application/credit-balance-get.ts";
import { creditDeduct } from "#/credit/application/credit-deduct.ts";
import { creditRefund } from "#/credit/application/credit-refund.ts";
import { creditSignupBonus } from "#/credit/application/credit-signup-bonus.ts";
import { creditTransactionsList } from "#/credit/application/credit-transactions-list.ts";
import {
	CreditRepo,
	type TCreditAccountRow,
	type TCreditRepo,
	type TCreditRepoId,
	type TCreditTransactionInsertInput,
	type TCreditTransactionRow,
} from "#/credit/domain/credit.ts";
import { EBadRequest, EConflict, ENotFound } from "#/shared/errors.ts";

const USER_ID = "user-123";
const ACTOR_ID = "admin-456";
const CREDIT_ID = "11111111-1111-4111-8111-111111111111";
const TRANSACTION_ID = "22222222-2222-4222-8222-222222222222";
const FIXED_DATE = new Date("2026-01-15T10:30:00.000Z");

type TState = {
	account: TCreditAccountRow | null;
	transactions: TCreditTransactionRow[];
};

const createFakeCreditLayer = (
	initialAccount: TCreditAccountRow | null,
	overrides?: Partial<TCreditRepo>,
): { layer: Layer.Layer<TCreditRepoId>; state: TState } => {
	const state: TState = {
		account: initialAccount ? { ...initialAccount } : null,
		transactions: [],
	};

	const baseRepo: TCreditRepo = {
		findAccountByUserId: (userId) =>
			Effect.sync(() => {
				const hasAccount = !!state.account;
				const currentAccount = state.account;
				const isMatchingUser =
					hasAccount &&
					currentAccount !== null &&
					currentAccount.userId === userId;
				if (isMatchingUser) {
					return currentAccount ? { ...currentAccount } : null;
				}
				return null;
			}),
		createAccount: (userId, balance) =>
			Effect.gen(function* () {
				const hasAccount = !!state.account;
				const currentAccount = state.account;
				const isSameUser =
					hasAccount &&
					currentAccount !== null &&
					currentAccount.userId === userId;
				if (isSameUser) {
					const conflictError = new EConflict({
						message: "Credit account already exists",
					});
					return yield* conflictError;
				}
				const created: TCreditAccountRow = {
					id: CREDIT_ID,
					userId,
					balance,
					createdAt: FIXED_DATE,
					updatedAt: FIXED_DATE,
				};
				state.account = created;
				return { ...created };
			}),
		applyBalanceDelta: (userId, delta) =>
			Effect.sync(() => {
				const currentAccount = state.account;
				const isMissingOrMismatch =
					!currentAccount || currentAccount.userId !== userId;
				if (isMissingOrMismatch) {
					return null;
				}
				const nextBalance = currentAccount.balance + delta;
				const isNegative = nextBalance < 0;
				if (isNegative) {
					return null;
				}
				const updated: TCreditAccountRow = {
					...currentAccount,
					balance: nextBalance,
					updatedAt: new Date(),
				};
				state.account = updated;
				return { ...updated };
			}),
		atomicDeductBalance: (userId, amount) =>
			baseRepo.applyBalanceDelta(userId, -amount),
		atomicAddBalance: (userId, amount) =>
			baseRepo.applyBalanceDelta(userId, amount),
		insertTransaction: (input: TCreditTransactionInsertInput) =>
			Effect.sync(() => {
				const createdRow: TCreditTransactionRow = {
					id: TRANSACTION_ID,
					creditId: input.creditId,
					userId: input.userId,
					type: input.type,
					amount: input.amount,
					balanceAfter: input.balanceAfter,
					category: input.category,
					referenceType: input.referenceType,
					referenceId: input.referenceId,
					createdBy: input.createdBy,
					createdAt: FIXED_DATE,
					updatedAt: FIXED_DATE,
				};
				state.transactions.push(createdRow);
				return createdRow;
			}),
		listTransactionsByUserId: (userId, pagination) =>
			Effect.sync(() => {
				const userTransactions = state.transactions.filter(
					(transaction) => transaction.userId === userId,
				);
				const startIndex = (pagination.page - 1) * pagination.pageSize;
				const endIndex = startIndex + pagination.pageSize;
				const pageItems = userTransactions.slice(startIndex, endIndex);
				return {
					items: pageItems,
					total: userTransactions.length,
				};
			}),
	};

	const repo = CreditRepo.of({
		...baseRepo,
		...overrides,
	});

	return {
		layer: Layer.succeed(CreditRepo, repo),
		state,
	};
};

describe("credit application", () => {
	it("returns balance for existing account and zero when missing", async () => {
		const existing = createFakeCreditLayer({
			id: CREDIT_ID,
			userId: USER_ID,
			balance: 12,
			createdAt: FIXED_DATE,
			updatedAt: FIXED_DATE,
		});
		const existingEffect = creditBalanceGet(USER_ID).pipe(
			Effect.provide(existing.layer),
		);
		const existingResult = await Effect.runPromise(existingEffect);
		expect(existingResult).toEqual({ balance: 12 });

		const missing = createFakeCreditLayer(null);
		const missingEffect = creditBalanceGet(USER_ID).pipe(
			Effect.provide(missing.layer),
		);
		const missingResult = await Effect.runPromise(missingEffect);
		expect(missingResult).toEqual({ balance: 0 });
	});

	it("lists paginated transactions with ISO timestamps", async () => {
		const fake = createFakeCreditLayer({
			id: CREDIT_ID,
			userId: USER_ID,
			balance: 5,
			createdAt: FIXED_DATE,
			updatedAt: FIXED_DATE,
		});
		fake.state.transactions.push({
			id: TRANSACTION_ID,
			creditId: CREDIT_ID,
			userId: USER_ID,
			type: CREDIT_TRANSACTION_TYPE.CREDIT,
			amount: 5,
			balanceAfter: 5,
			category: CREDIT_TRANSACTION_CATEGORY.SIGNUP_BONUS,
			referenceType: CREDIT_REFERENCE_TYPE.USER,
			referenceId: USER_ID,
			createdBy: USER_ID,
			createdAt: FIXED_DATE,
			updatedAt: FIXED_DATE,
		});

		const listEffect = creditTransactionsList(USER_ID, {
			page: 1,
			pageSize: 10,
		}).pipe(Effect.provide(fake.layer));
		const result = await Effect.runPromise(listEffect);

		expect(result.total).toBe(1);
		expect(result.page).toBe(1);
		expect(result.pageSize).toBe(10);
		expect(result.items[0]).toEqual({
			id: TRANSACTION_ID,
			userId: USER_ID,
			type: CREDIT_TRANSACTION_TYPE.CREDIT,
			category: CREDIT_TRANSACTION_CATEGORY.SIGNUP_BONUS,
			amount: 5,
			balanceAfter: 5,
			referenceType: CREDIT_REFERENCE_TYPE.USER,
			referenceId: USER_ID,
			createdAt: FIXED_DATE.toISOString(),
		});
	});

	it("grants signup bonus idempotently", async () => {
		const fake = createFakeCreditLayer(null);
		const firstEffect = creditSignupBonus(USER_ID).pipe(
			Effect.provide(fake.layer),
		);
		const firstResult = await Effect.runPromise(firstEffect);

		expect(firstResult).toEqual({ balance: CREDIT_INITIAL_BALANCE });
		expect(fake.state.account?.balance).toBe(5);
		expect(fake.state.transactions).toHaveLength(1);
		expect(fake.state.transactions[0]?.category).toBe(
			CREDIT_TRANSACTION_CATEGORY.SIGNUP_BONUS,
		);

		const secondEffect = creditSignupBonus(USER_ID).pipe(
			Effect.provide(fake.layer),
		);
		const secondResult = await Effect.runPromise(secondEffect);

		expect(secondResult).toEqual({ balance: CREDIT_INITIAL_BALANCE });
		expect(fake.state.transactions).toHaveLength(1);
	});

	it("handles conflict race in signup bonus idempotently", async () => {
		const racedAccount: TCreditAccountRow = {
			id: CREDIT_ID,
			userId: USER_ID,
			balance: CREDIT_INITIAL_BALANCE,
			createdAt: FIXED_DATE,
			updatedAt: FIXED_DATE,
		};
		const findMock = vi
			.fn()
			.mockReturnValueOnce(Effect.succeed(null))
			.mockReturnValueOnce(Effect.succeed(racedAccount));
		const conflictError = new EConflict({
			message: "Credit account already exists",
		});
		const createMock = vi.fn().mockReturnValue(Effect.fail(conflictError));
		const fake = createFakeCreditLayer(null, {
			findAccountByUserId: findMock,
			createAccount: createMock,
		});

		const effect = creditSignupBonus(USER_ID).pipe(Effect.provide(fake.layer));
		const result = await Effect.runPromise(effect);

		expect(result).toEqual({ balance: CREDIT_INITIAL_BALANCE });
		expect(findMock).toHaveBeenCalledTimes(2);
	});

	it("deducts credits, validates inputs, and compensates on transaction failure", async () => {
		const fake = createFakeCreditLayer({
			id: CREDIT_ID,
			userId: USER_ID,
			balance: 5,
			createdAt: FIXED_DATE,
			updatedAt: FIXED_DATE,
		});

		const deductEffect = creditDeduct({
			userId: USER_ID,
			amount: 2,
			category: CREDIT_TRANSACTION_CATEGORY.APPLICATION_PROCESS,
			referenceType: CREDIT_REFERENCE_TYPE.APPLICATION,
			referenceId: "app-1",
		}).pipe(Effect.provide(fake.layer));
		const deductResult = await Effect.runPromise(deductEffect);
		expect(deductResult).toEqual({ balance: 3 });
		expect(fake.state.transactions[0]?.type).toBe(
			CREDIT_TRANSACTION_TYPE.DEBIT,
		);

		const insufficientEffect = creditDeduct({
			userId: USER_ID,
			amount: 4,
			category: CREDIT_TRANSACTION_CATEGORY.SEARCH,
		}).pipe(Effect.provide(fake.layer), Effect.flip);
		const insufficientError = await Effect.runPromise(insufficientEffect);
		expect(insufficientError).toBeInstanceOf(EBadRequest);

		const invalidAmountEffect = creditDeduct({
			userId: USER_ID,
			amount: 0,
			category: CREDIT_TRANSACTION_CATEGORY.SEARCH,
		}).pipe(Effect.provide(fake.layer), Effect.flip);
		const invalidAmountError = await Effect.runPromise(invalidAmountEffect);
		expect(invalidAmountError).toBeInstanceOf(EBadRequest);

		const missingLayer = createFakeCreditLayer(null).layer;
		const missingEffect = creditDeduct({
			userId: USER_ID,
			amount: 1,
			category: CREDIT_TRANSACTION_CATEGORY.SEARCH,
		}).pipe(Effect.provide(missingLayer), Effect.flip);
		const missingError = await Effect.runPromise(missingEffect);
		expect(missingError).toBeInstanceOf(ENotFound);

		const duplicateError = new EConflict({ message: "Duplicate" });
		const failingInsertLayer = createFakeCreditLayer(
			{
				id: CREDIT_ID,
				userId: USER_ID,
				balance: 5,
				createdAt: FIXED_DATE,
				updatedAt: FIXED_DATE,
			},
			{
				insertTransaction: vi.fn().mockReturnValue(Effect.fail(duplicateError)),
			},
		);
		const rollbackEffect = creditDeduct({
			userId: USER_ID,
			amount: 2,
			category: CREDIT_TRANSACTION_CATEGORY.PARSE_CV,
		}).pipe(Effect.provide(failingInsertLayer.layer), Effect.flip);
		const rollbackError = await Effect.runPromise(rollbackEffect);
		expect(rollbackError).toBeInstanceOf(EConflict);
		expect(failingInsertLayer.state.account?.balance).toBe(5);
	});

	it("refunds credits and rolls back on duplicate refund transaction", async () => {
		const fake = createFakeCreditLayer({
			id: CREDIT_ID,
			userId: USER_ID,
			balance: 3,
			createdAt: FIXED_DATE,
			updatedAt: FIXED_DATE,
		});

		const refundEffect = creditRefund({
			userId: USER_ID,
			amount: 2,
			referenceType: CREDIT_REFERENCE_TYPE.APPLICATION,
			referenceId: "app-1",
		}).pipe(Effect.provide(fake.layer));
		const refundResult = await Effect.runPromise(refundEffect);
		expect(refundResult).toEqual({ balance: 5 });
		expect(fake.state.transactions[0]?.category).toBe(
			CREDIT_TRANSACTION_CATEGORY.REFUND,
		);

		const duplicateError = new EConflict({ message: "Duplicate" });
		const conflictFake = createFakeCreditLayer(
			{
				id: CREDIT_ID,
				userId: USER_ID,
				balance: 5,
				createdAt: FIXED_DATE,
				updatedAt: FIXED_DATE,
			},
			{
				insertTransaction: vi.fn().mockReturnValue(Effect.fail(duplicateError)),
			},
		);
		const conflictEffect = creditRefund({
			userId: USER_ID,
			amount: 2,
			referenceType: CREDIT_REFERENCE_TYPE.APPLICATION,
			referenceId: "app-1",
		}).pipe(Effect.provide(conflictFake.layer), Effect.flip);
		const conflictResult = await Effect.runPromise(conflictEffect);
		expect(conflictResult).toBeInstanceOf(EConflict);
		expect(conflictFake.state.account?.balance).toBe(5);
	});

	it("adjusts credits positively and negatively while keeping transaction amount positive", async () => {
		const fake = createFakeCreditLayer({
			id: CREDIT_ID,
			userId: USER_ID,
			balance: 5,
			createdAt: FIXED_DATE,
			updatedAt: FIXED_DATE,
		});

		const addEffect = creditAdjust(
			{
				userId: USER_ID,
				amount: 10,
				category: CREDIT_TRANSACTION_CATEGORY.ADMIN_ADJUSTMENT,
				referenceId: "ticket-1",
			},
			ACTOR_ID,
		).pipe(Effect.provide(fake.layer));
		const addResult = await Effect.runPromise(addEffect);
		expect(addResult).toEqual({ balance: 15 });
		expect(fake.state.transactions[0]?.type).toBe(
			CREDIT_TRANSACTION_TYPE.CREDIT,
		);
		expect(fake.state.transactions[0]?.amount).toBe(10);

		const subtractEffect = creditAdjust(
			{
				userId: USER_ID,
				amount: -4,
				category: CREDIT_TRANSACTION_CATEGORY.ADMIN_ADJUSTMENT,
			},
			ACTOR_ID,
		).pipe(Effect.provide(fake.layer));
		const subtractResult = await Effect.runPromise(subtractEffect);
		expect(subtractResult).toEqual({ balance: 11 });
		expect(fake.state.transactions[1]?.type).toBe(
			CREDIT_TRANSACTION_TYPE.DEBIT,
		);
		expect(fake.state.transactions[1]?.amount).toBe(4);

		const zeroEffect = creditAdjust(
			{
				userId: USER_ID,
				amount: 0,
				category: CREDIT_TRANSACTION_CATEGORY.ADMIN_ADJUSTMENT,
			},
			ACTOR_ID,
		).pipe(Effect.provide(fake.layer), Effect.flip);
		const zeroError = await Effect.runPromise(zeroEffect);
		expect(zeroError).toBeInstanceOf(EBadRequest);

		const overdraftEffect = creditAdjust(
			{
				userId: USER_ID,
				amount: -20,
				category: CREDIT_TRANSACTION_CATEGORY.ADMIN_ADJUSTMENT,
			},
			ACTOR_ID,
		).pipe(Effect.provide(fake.layer), Effect.flip);
		const overdraftError = await Effect.runPromise(overdraftEffect);
		expect(overdraftError).toBeInstanceOf(EBadRequest);
	});
});
