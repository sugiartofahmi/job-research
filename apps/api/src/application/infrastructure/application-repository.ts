import { A } from "@mobily/ts-belt";
import { and, count, desc, eq, sql } from "drizzle-orm";
import { Effect, Layer } from "effect";
import { match, P } from "ts-pattern";
import {
	ApplicationRepo,
	type TApplicationRecord,
	type TApplicationRepo,
} from "#/application/domain/application.ts";
import { applicationCvAndNoteOpsOf } from "#/application/infrastructure/application-cv-note-queries.ts";
import { toApplicationRecord } from "#/application/infrastructure/application-record.ts";
import {
	applicationWorkerOpsOf,
	selectCvRow,
} from "#/application/infrastructure/application-worker-queries.ts";
import { DbService } from "#/platform/db/db-service.ts";
import { applicationCvs } from "#/platform/db/tables/application-cvs.ts";
import { applications } from "#/platform/db/tables/applications.ts";
import { dbActive } from "#/platform/db/transaction.ts";
import { EDatabase } from "#/shared/errors.ts";
import { offsetFor } from "#/shared/pagination.ts";

export const applicationRepoLayer = Layer.effect(
	ApplicationRepo,
	Effect.gen(function* () {
		const { db } = yield* DbService;

		const create: TApplicationRepo["create"] = (data) =>
			Effect.tryPromise({
				try: async () => {
					const activeDb = dbActive(db);
					const rows = await activeDb
						.insert(applications)
						.values({
							userId: data.userId,
							jobSearchId: data.jobSearchId,
							source: data.source,
							jobUrl: data.jobUrl,
							jobTitle: data.jobTitle,
							companyName: data.companyName,
							location: data.location,
							status: data.status,
						})
						.returning();
					const [row] = rows;
					const isRowMissing = !row;
					if (isRowMissing) {
						throw new Error("Application insert returned no rows");
					}
					return toApplicationRecord(row, null);
				},
				catch: (cause) => new EDatabase({ cause }),
			});

		const createMany: TApplicationRepo["createMany"] = (items) =>
			Effect.tryPromise({
				try: async () => {
					const activeDb = dbActive(db);
					const values = A.map(items, (item) => ({
						userId: item.userId,
						jobSearchId: item.jobSearchId,
						source: item.source,
						jobUrl: item.jobUrl,
						jobTitle: item.jobTitle,
						companyName: item.companyName,
						location: item.location,
						status: item.status,
					}));
					const rows = await activeDb
						.insert(applications)
						.values([...values])
						.returning();
					return A.map(rows, (row) => toApplicationRecord(row, null));
				},
				catch: (cause) => new EDatabase({ cause }),
			});

		const listByUser: TApplicationRepo["listByUser"] = (userId, pagination) =>
			Effect.tryPromise({
				try: async () => {
					const activeDb = dbActive(db);
					const condition = eq(applications.userId, userId);
					const joinCondition = eq(
						applicationCvs.applicationId,
						applications.id,
					);
					const orderCondition = desc(applications.createdAt);
					const pageOffset = offsetFor(pagination);
					const itemsQuery = activeDb
						.select({ application: applications, cv: applicationCvs })
						.from(applications)
						.leftJoin(applicationCvs, joinCondition)
						.where(condition)
						.orderBy(orderCondition)
						.limit(pagination.pageSize)
						.offset(pageOffset);
					const totalQuery = activeDb
						.select({ value: count() })
						.from(applications)
						.where(condition);
					const [rows, totalRows] = await Promise.all([itemsQuery, totalQuery]);
					const total = totalRows[0]?.value ?? 0;
					const mappedItems = A.map(rows, (row) =>
						toApplicationRecord(row.application, row.cv),
					);
					return { items: mappedItems, total };
				},
				catch: (cause) => new EDatabase({ cause }),
			});

		const listByUserAndStatus: TApplicationRepo["listByUserAndStatus"] = (
			input,
		) =>
			Effect.tryPromise({
				try: async () => {
					const activeDb = dbActive(db);
					const userMatch = eq(applications.userId, input.userId);
					const statusMatch = eq(applications.status, input.status);
					const condition = and(userMatch, statusMatch);
					const joinCondition = eq(
						applicationCvs.applicationId,
						applications.id,
					);
					const orderCondition = desc(applications.createdAt);
					const pageOffset = offsetFor(input.pagination);
					const itemsQuery = activeDb
						.select({ application: applications, cv: applicationCvs })
						.from(applications)
						.leftJoin(applicationCvs, joinCondition)
						.where(condition)
						.orderBy(orderCondition)
						.limit(input.pagination.pageSize)
						.offset(pageOffset);
					const totalQuery = activeDb
						.select({ value: count() })
						.from(applications)
						.where(condition);
					const [rows, totalRows] = await Promise.all([itemsQuery, totalQuery]);
					const total = totalRows[0]?.value ?? 0;
					const mappedItems = A.map(rows, (row) =>
						toApplicationRecord(row.application, row.cv),
					);
					return { items: mappedItems, total };
				},
				catch: (cause) => new EDatabase({ cause }),
			});

		const findById: TApplicationRepo["findById"] = (id) =>
			Effect.tryPromise({
				try: async () => {
					const activeDb = dbActive(db);
					const condition = eq(applications.id, id);
					const joinCondition = eq(
						applicationCvs.applicationId,
						applications.id,
					);
					const rows = await activeDb
						.select({ application: applications, cv: applicationCvs })
						.from(applications)
						.leftJoin(applicationCvs, joinCondition)
						.where(condition)
						.limit(1);
					const [row] = rows;
					return match(row)
						.with(P.nullish, () => null)
						.otherwise((found) =>
							toApplicationRecord(found.application, found.cv),
						);
				},
				catch: (cause) => new EDatabase({ cause }),
			});

		const findByIdAndUserId: TApplicationRepo["findByIdAndUserId"] = (
			id,
			userId,
		) =>
			Effect.tryPromise({
				try: async () => {
					const activeDb = dbActive(db);
					const idMatch = eq(applications.id, id);
					const userMatch = eq(applications.userId, userId);
					const condition = and(idMatch, userMatch);
					const joinCondition = eq(
						applicationCvs.applicationId,
						applications.id,
					);
					const rows = await activeDb
						.select({ application: applications, cv: applicationCvs })
						.from(applications)
						.leftJoin(applicationCvs, joinCondition)
						.where(condition)
						.limit(1);
					const [row] = rows;
					return match(row)
						.with(P.nullish, () => null)
						.otherwise((found) =>
							toApplicationRecord(found.application, found.cv),
						);
				},
				catch: (cause) => new EDatabase({ cause }),
			});

		const updateStatus: TApplicationRepo["updateStatus"] = (input) =>
			Effect.tryPromise({
				try: async () => {
					const activeDb = dbActive(db);
					const idMatch = eq(applications.id, input.id);
					const userMatch = eq(applications.userId, input.userId);
					const condition = and(idMatch, userMatch);
					const versionIncrement = sql`${applications.version} + 1`;
					const rows = await activeDb
						.update(applications)
						.set({
							status: input.status,
							appliedAt: input.appliedAt,
							version: versionIncrement,
							updatedAt: new Date(),
						})
						.where(condition)
						.returning();
					const [updatedRow] = rows;
					return match(updatedRow)
						.with(
							P.nullish,
							async (): Promise<TApplicationRecord | null> => null,
						)
						.otherwise(async (found): Promise<TApplicationRecord | null> => {
							const cvRow = await selectCvRow(db, found.id);
							return toApplicationRecord(found, cvRow);
						});
				},
				catch: (cause) => new EDatabase({ cause }),
			});

		const updateStatusWithVersion: TApplicationRepo["updateStatusWithVersion"] =
			(input) =>
				Effect.tryPromise({
					try: async () => {
						const activeDb = dbActive(db);
						const idMatch = eq(applications.id, input.id);
						const userMatch = eq(applications.userId, input.userId);
						const versionMatch = eq(applications.version, input.version);
						const condition = and(idMatch, userMatch, versionMatch);
						const versionIncrement = sql`${applications.version} + 1`;
						const rows = await activeDb
							.update(applications)
							.set({
								status: input.status,
								appliedAt: input.appliedAt,
								version: versionIncrement,
								updatedAt: new Date(),
							})
							.where(condition)
							.returning();
						const [updatedRow] = rows;
						return match(updatedRow)
							.with(
								P.nullish,
								async (): Promise<TApplicationRecord | null> => null,
							)
							.otherwise(async (found): Promise<TApplicationRecord | null> => {
								const cvRow = await selectCvRow(db, found.id);
								return toApplicationRecord(found, cvRow);
							});
					},
					catch: (cause) => new EDatabase({ cause }),
				});

		const removeByIdAndUserId: TApplicationRepo["removeByIdAndUserId"] = (
			id,
			userId,
		) =>
			Effect.tryPromise({
				try: async () => {
					const activeDb = dbActive(db);
					const idMatch = eq(applications.id, id);
					const userMatch = eq(applications.userId, userId);
					const condition = and(idMatch, userMatch);
					const deletedRows = await activeDb
						.delete(applications)
						.where(condition)
						.returning({ id: applications.id });
					return deletedRows.length > 0;
				},
				catch: (cause) => new EDatabase({ cause }),
			});

		return ApplicationRepo.of({
			create,
			createMany,
			listByUser,
			listByUserAndStatus,
			findById,
			findByIdAndUserId,
			updateStatus,
			updateStatusWithVersion,
			removeByIdAndUserId,
			...applicationWorkerOpsOf(db),
			...applicationCvAndNoteOpsOf(db),
		});
	}),
);
