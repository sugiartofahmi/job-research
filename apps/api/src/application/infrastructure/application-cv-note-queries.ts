import { A } from "@mobily/ts-belt";
import { and, asc, eq, sql } from "drizzle-orm";
import { Effect } from "effect";
import { match, P } from "ts-pattern";
import type { TApplicationRepo } from "#/application/domain/application.ts";
import {
	toApplicationCvRecord,
	toApplicationNoteRecord,
} from "#/application/infrastructure/application-record.ts";
import type { TDb } from "#/platform/db/client.ts";
import { applicationCvs } from "#/platform/db/tables/application-cvs.ts";
import { applicationNotes } from "#/platform/db/tables/application-notes.ts";
import { dbActive } from "#/platform/db/transaction.ts";
import { EDatabase } from "#/shared/errors.ts";

export type TApplicationCvAndNoteOps = Pick<
	TApplicationRepo,
	| "upsertCv"
	| "updateCvPaths"
	| "updateCvStatus"
	| "listNotesByApplicationId"
	| "addNote"
	| "deleteNoteById"
>;

export const applicationCvAndNoteOpsOf = (
	db: TDb,
): TApplicationCvAndNoteOps => {
	const upsertCv: TApplicationCvAndNoteOps["upsertCv"] = (data) =>
		Effect.tryPromise({
			try: async () => {
				const activeDb = dbActive(db);
				const now = new Date();
				const versionIncrement = sql`${applicationCvs.version} + 1`;
				const rows = await activeDb
					.insert(applicationCvs)
					.values({
						applicationId: data.applicationId,
						userId: data.userId,
						templateId: data.templateId,
						content: data.content,
						texFilePath: data.texFilePath,
						pdfFilePath: data.pdfFilePath,
						status: data.status,
						errorMessage: data.errorMessage,
						updatedAt: now,
					})
					.onConflictDoUpdate({
						target: applicationCvs.applicationId,
						set: {
							templateId: data.templateId,
							content: data.content,
							texFilePath: data.texFilePath,
							pdfFilePath: data.pdfFilePath,
							status: data.status,
							errorMessage: data.errorMessage,
							version: versionIncrement,
							updatedAt: now,
						},
					})
					.returning();
				const [row] = rows;
				const isRowMissing = !row;
				if (isRowMissing) {
					throw new Error("Application CV upsert returned no rows");
				}
				return toApplicationCvRecord(row);
			},
			catch: (cause) => new EDatabase({ cause }),
		});

	const updateCvPaths: TApplicationCvAndNoteOps["updateCvPaths"] = (input) =>
		Effect.tryPromise({
			try: async () => {
				const activeDb = dbActive(db);
				const condition = eq(applicationCvs.applicationId, input.applicationId);
				const versionIncrement = sql`${applicationCvs.version} + 1`;
				const rows = await activeDb
					.update(applicationCvs)
					.set({
						templateId: input.templateId,
						texFilePath: input.texFilePath,
						pdfFilePath: input.pdfFilePath,
						status: input.status,
						errorMessage: null,
						version: versionIncrement,
						updatedAt: new Date(),
					})
					.where(condition)
					.returning();
				const [row] = rows;
				return match(row)
					.with(P.nullish, () => null)
					.otherwise((found) => toApplicationCvRecord(found));
			},
			catch: (cause) => new EDatabase({ cause }),
		});

	const updateCvStatus: TApplicationCvAndNoteOps["updateCvStatus"] = (input) =>
		Effect.tryPromise({
			try: async () => {
				const activeDb = dbActive(db);
				const condition = eq(applicationCvs.applicationId, input.applicationId);
				const versionIncrement = sql`${applicationCvs.version} + 1`;
				const rows = await activeDb
					.update(applicationCvs)
					.set({
						status: input.status,
						errorMessage: input.errorMessage,
						version: versionIncrement,
						updatedAt: new Date(),
					})
					.where(condition)
					.returning();
				const [row] = rows;
				return match(row)
					.with(P.nullish, () => null)
					.otherwise((found) => toApplicationCvRecord(found));
			},
			catch: (cause) => new EDatabase({ cause }),
		});

	const listNotesByApplicationId: TApplicationCvAndNoteOps["listNotesByApplicationId"] =
		(applicationId) =>
			Effect.tryPromise({
				try: async () => {
					const activeDb = dbActive(db);
					const condition = eq(applicationNotes.applicationId, applicationId);
					const orderCondition = asc(applicationNotes.createdAt);
					const rows = await activeDb
						.select()
						.from(applicationNotes)
						.where(condition)
						.orderBy(orderCondition);
					return A.map(rows, toApplicationNoteRecord);
				},
				catch: (cause) => new EDatabase({ cause }),
			});

	const addNote: TApplicationCvAndNoteOps["addNote"] = (data) =>
		Effect.tryPromise({
			try: async () => {
				const activeDb = dbActive(db);
				const rows = await activeDb
					.insert(applicationNotes)
					.values({
						applicationId: data.applicationId,
						userId: data.userId,
						category: data.category,
						title: data.title,
						content: data.content,
					})
					.returning();
				const [row] = rows;
				const isRowMissing = !row;
				if (isRowMissing) {
					throw new Error("Application note insert returned no rows");
				}
				return toApplicationNoteRecord(row);
			},
			catch: (cause) => new EDatabase({ cause }),
		});

	const deleteNoteById: TApplicationCvAndNoteOps["deleteNoteById"] = (input) =>
		Effect.tryPromise({
			try: async () => {
				const activeDb = dbActive(db);
				const idMatch = eq(applicationNotes.id, input.noteId);
				const applicationMatch = eq(
					applicationNotes.applicationId,
					input.applicationId,
				);
				const userMatch = eq(applicationNotes.userId, input.userId);
				const condition = and(idMatch, applicationMatch, userMatch);
				const deletedRows = await activeDb
					.delete(applicationNotes)
					.where(condition)
					.returning({ id: applicationNotes.id });
				return deletedRows.length > 0;
			},
			catch: (cause) => new EDatabase({ cause }),
		});

	return {
		upsertCv,
		updateCvPaths,
		updateCvStatus,
		listNotesByApplicationId,
		addNote,
		deleteNoteById,
	};
};
