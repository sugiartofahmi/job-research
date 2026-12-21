import { A } from "@mobily/ts-belt";
import { and, count, desc, eq } from "drizzle-orm";
import { Effect, Layer } from "effect";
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
					const foundRow = rows[0];
					return foundRow ? toJobSearchRecord(foundRow) : null;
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

		return JobSearchRepo.of({
			insert,
			findByIdForUser,
			listByUser,
		});
	}),
);
