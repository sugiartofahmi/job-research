import { JOB_SEARCH_STATUS } from "@app/schemas";
import { A } from "@mobily/ts-belt";
import { and, asc, count, desc, eq, lt } from "drizzle-orm";
import { Effect, Layer } from "effect";
import { match, P } from "ts-pattern";
import {
	JobSearchRepo,
	type TJobSearchRecord,
	type TJobSearchRepo,
} from "#/job-search/domain/job-search.ts";
import { DbService } from "#/platform/db/db-service.ts";
import { jobSearches } from "#/platform/db/tables/job-searches.ts";
import { dbActive } from "#/platform/db/transaction.ts";
import { EDatabase } from "#/shared/errors.ts";
import { offsetFor } from "#/shared/pagination.ts";

const toJobSearchRecord = (
	row: typeof jobSearches.$inferSelect,
): TJobSearchRecord => ({
	id: row.id,
	userId: row.userId,
	query: row.query,
	location: row.location,
	filters: row.filters,
	results: [...row.results],
	resultCount: row.resultCount,
	status: row.status,
	errorMessage: row.errorMessage,
	createdAt: row.createdAt,
	updatedAt: row.updatedAt,
});

export const jobSearchRepoLayer = Layer.effect(
	JobSearchRepo,
	Effect.gen(function* () {
		const { db } = yield* DbService;

		const insert: TJobSearchRepo["insert"] = (input) =>
			Effect.tryPromise({
				try: async () => {
					const activeDb = dbActive(db);
					const insertedRows = await activeDb
						.insert(jobSearches)
						.values({
							id: input.id,
							userId: input.userId,
							query: input.query,
							location: input.location,
							filters: input.filters,
							results: [...input.results],
							resultCount: input.resultCount,
							status: input.status,
							errorMessage: input.errorMessage,
						})
						.returning();
					const [insertedRow] = insertedRows;
					const isInsertMissing = !insertedRow;
					if (isInsertMissing) {
						throw new Error("Job search insert returned no rows");
					}
					return toJobSearchRecord(insertedRow);
				},
				catch: (cause) => new EDatabase({ cause }),
			});

		const findById: TJobSearchRepo["findById"] = (id) =>
			Effect.tryPromise({
				try: async () => {
					const activeDb = dbActive(db);
					const idMatch = eq(jobSearches.id, id);
					const rows = await activeDb
						.select()
						.from(jobSearches)
						.where(idMatch)
						.limit(1);
					const [foundRow] = rows;
					return match(foundRow)
						.with(P.nullish, () => null)
						.otherwise((row) => toJobSearchRecord(row));
				},
				catch: (cause) => new EDatabase({ cause }),
			});

		const findByIdForUser: TJobSearchRepo["findByIdForUser"] = (id, userId) =>
			Effect.tryPromise({
				try: async () => {
					const activeDb = dbActive(db);
					const idMatch = eq(jobSearches.id, id);
					const userMatch = eq(jobSearches.userId, userId);
					const whereCondition = and(idMatch, userMatch);
					const rows = await activeDb
						.select()
						.from(jobSearches)
						.where(whereCondition)
						.limit(1);
					const [foundRow] = rows;
					return match(foundRow)
						.with(P.nullish, () => null)
						.otherwise((row) => toJobSearchRecord(row));
				},
				catch: (cause) => new EDatabase({ cause }),
			});

		const listByUser: TJobSearchRepo["listByUser"] = (userId, pagination) =>
			Effect.tryPromise({
				try: async () => {
					const activeDb = dbActive(db);
					const userCondition = eq(jobSearches.userId, userId);
					const createdAtDesc = desc(jobSearches.createdAt);
					const offsetValue = offsetFor(pagination);
					const itemsPromise = activeDb
						.select()
						.from(jobSearches)
						.where(userCondition)
						.orderBy(createdAtDesc)
						.limit(pagination.pageSize)
						.offset(offsetValue);
					const countPromise = activeDb
						.select({ value: count() })
						.from(jobSearches)
						.where(userCondition);
					const [rows, countRows] = await Promise.all([
						itemsPromise,
						countPromise,
					]);
					const total = countRows[0]?.value ?? 0;
					const items = A.map(rows, toJobSearchRecord);
					return { items, total };
				},
				catch: (cause) => new EDatabase({ cause }),
			});

		const markProcessing: TJobSearchRepo["markProcessing"] = (id) =>
			Effect.tryPromise({
				try: async () => {
					const activeDb = dbActive(db);
					const idMatch = eq(jobSearches.id, id);
					const queuedMatch = eq(jobSearches.status, JOB_SEARCH_STATUS.QUEUED);
					const whereCondition = and(idMatch, queuedMatch);
					const updatedRows = await activeDb
						.update(jobSearches)
						.set({
							status: JOB_SEARCH_STATUS.PROCESSING,
							errorMessage: null,
							updatedAt: new Date(),
						})
						.where(whereCondition)
						.returning();
					const [updatedRow] = updatedRows;
					return match(updatedRow)
						.with(P.nullish, () => null)
						.otherwise((row) => toJobSearchRecord(row));
				},
				catch: (cause) => new EDatabase({ cause }),
			});

		const markCompleted: TJobSearchRepo["markCompleted"] = (input) =>
			Effect.tryPromise({
				try: async () => {
					const activeDb = dbActive(db);
					const idMatch = eq(jobSearches.id, input.id);
					const updatedRows = await activeDb
						.update(jobSearches)
						.set({
							results: [...input.results],
							resultCount: input.resultCount,
							status: JOB_SEARCH_STATUS.COMPLETED,
							errorMessage: null,
							updatedAt: new Date(),
						})
						.where(idMatch)
						.returning();
					const [updatedRow] = updatedRows;
					return match(updatedRow)
						.with(P.nullish, () => null)
						.otherwise((row) => toJobSearchRecord(row));
				},
				catch: (cause) => new EDatabase({ cause }),
			});

		const markFailed: TJobSearchRepo["markFailed"] = (input) =>
			Effect.tryPromise({
				try: async () => {
					const activeDb = dbActive(db);
					const idMatch = eq(jobSearches.id, input.id);
					const updatedRows = await activeDb
						.update(jobSearches)
						.set({
							status: JOB_SEARCH_STATUS.FAILED,
							errorMessage: input.errorMessage,
							updatedAt: new Date(),
						})
						.where(idMatch)
						.returning();
					const [updatedRow] = updatedRows;
					return match(updatedRow)
						.with(P.nullish, () => null)
						.otherwise((row) => toJobSearchRecord(row));
				},
				catch: (cause) => new EDatabase({ cause }),
			});

		const findByStatusAndUpdatedBefore: TJobSearchRepo["findByStatusAndUpdatedBefore"] =
			(input) =>
				Effect.tryPromise({
					try: async () => {
						const activeDb = dbActive(db);
						const statusMatch = eq(jobSearches.status, input.status);
						const cutoffMatch = lt(jobSearches.updatedAt, input.cutoff);
						const whereCondition = and(statusMatch, cutoffMatch);
						const updatedAtAsc = asc(jobSearches.updatedAt);
						const rows = await activeDb
							.select()
							.from(jobSearches)
							.where(whereCondition)
							.orderBy(updatedAtAsc);
						return A.map(rows, toJobSearchRecord);
					},
					catch: (cause) => new EDatabase({ cause }),
				});

		return JobSearchRepo.of({
			insert,
			findById,
			findByIdForUser,
			listByUser,
			markProcessing,
			markCompleted,
			markFailed,
			findByStatusAndUpdatedBefore,
		});
	}),
);
