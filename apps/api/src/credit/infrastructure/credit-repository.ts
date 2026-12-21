import { and, count, desc, eq, sql } from "drizzle-orm";
import { Effect, Layer } from "effect";
import { CreditRepo, type TCreditRepo } from "#/credit/domain/credit.ts";
import { DbService } from "#/platform/db/db-service.ts";
import { creditTransactions } from "#/platform/db/tables/credit-transactions.ts";
import { credits } from "#/platform/db/tables/credits.ts";
import { dbActive } from "#/platform/db/transaction.ts";
import { isUniqueViolation } from "#/platform/db/unique-violation.ts";
import { EConflict, EDatabase } from "#/shared/errors.ts";
import { offsetFor } from "#/shared/pagination.ts";

export const creditRepoLayer = Layer.effect(
	CreditRepo,
	Effect.gen(function* () {
		const { db } = yield* DbService;

		const findAccountByUserId: TCreditRepo["findAccountByUserId"] = (userId) =>
			Effect.tryPromise({
				try: async () => {
					const activeDb = dbActive(db);
					const userFilter = eq(credits.userId, userId);
					const [row] = await activeDb
						.select()
						.from(credits)
						.where(userFilter)
						.limit(1);
					return row ?? null;
				},
				catch: (cause) => new EDatabase({ cause }),
			});

		const createAccount: TCreditRepo["createAccount"] = (userId, balance) =>
			Effect.tryPromise({
				try: async () => {
					const activeDb = dbActive(db);
					const [row] = await activeDb
						.insert(credits)
						.values({
							userId,
							balance,
						})
						.returning();
					const isRowMissing = !row;
					if (isRowMissing) {
						throw new Error("Credit account insert returned no rows");
					}
					return row;
				},
				catch: (cause) =>
					isUniqueViolation(cause)
						? new EConflict({ message: "Credit account already exists" })
						: new EDatabase({ cause }),
			});

		const applyBalanceDelta: TCreditRepo["applyBalanceDelta"] = (
			userId,
			delta,
		) =>
			Effect.tryPromise({
				try: async () => {
					const activeDb = dbActive(db);
					const userFilter = eq(credits.userId, userId);
					const nonNegativeCheck = sql`${credits.balance} + ${delta} >= 0`;
					const whereClause = and(userFilter, nonNegativeCheck);
					const nextBalanceExpr = sql`${credits.balance} + ${delta}`;
					const updatedAt = new Date();
					const [row] = await activeDb
						.update(credits)
						.set({
							balance: nextBalanceExpr,
							updatedAt,
						})
						.where(whereClause)
						.returning();
					return row ?? null;
				},
				catch: (cause) => new EDatabase({ cause }),
			});

		const atomicDeductBalance: TCreditRepo["atomicDeductBalance"] = (
			userId,
			amount,
		) => applyBalanceDelta(userId, -amount);

		const atomicAddBalance: TCreditRepo["atomicAddBalance"] = (
			userId,
			amount,
		) => applyBalanceDelta(userId, amount);

		const insertTransaction: TCreditRepo["insertTransaction"] = (input) =>
			Effect.tryPromise({
				try: async () => {
					const activeDb = dbActive(db);
					const [row] = await activeDb
						.insert(creditTransactions)
						.values({
							creditId: input.creditId,
							userId: input.userId,
							type: input.type,
							amount: input.amount,
							balanceAfter: input.balanceAfter,
							category: input.category,
							referenceType: input.referenceType,
							referenceId: input.referenceId,
							createdBy: input.createdBy,
						})
						.returning();
					const isRowMissing = !row;
					if (isRowMissing) {
						throw new Error("Credit transaction insert returned no rows");
					}
					return row;
				},
				catch: (cause) =>
					isUniqueViolation(cause)
						? new EConflict({ message: "Duplicate credit transaction" })
						: new EDatabase({ cause }),
			});

		const listTransactionsByUserId: TCreditRepo["listTransactionsByUserId"] = (
			userId,
			pagination,
		) =>
			Effect.tryPromise({
				try: async () => {
					const activeDb = dbActive(db);
					const userFilter = eq(creditTransactions.userId, userId);
					const createdAtDesc = desc(creditTransactions.createdAt);
					const offset = offsetFor(pagination);
					const totalExpr = count();
					const itemsPromise = activeDb
						.select()
						.from(creditTransactions)
						.where(userFilter)
						.orderBy(createdAtDesc)
						.limit(pagination.pageSize)
						.offset(offset);
					const countPromise = activeDb
						.select({ value: totalExpr })
						.from(creditTransactions)
						.where(userFilter);
					const [items, [{ value: total }]] = await Promise.all([
						itemsPromise,
						countPromise,
					]);
					return { items, total };
				},
				catch: (cause) => new EDatabase({ cause }),
			});

		return CreditRepo.of({
			findAccountByUserId,
			createAccount,
			applyBalanceDelta,
			atomicDeductBalance,
			atomicAddBalance,
			insertTransaction,
			listTransactionsByUserId,
		});
	}),
);
