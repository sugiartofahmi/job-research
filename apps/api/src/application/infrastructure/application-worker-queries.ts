import { APPLICATION_STATUS } from "@app/schemas";
import { A } from "@mobily/ts-belt";
import { and, asc, eq, lt, sql } from "drizzle-orm";
import { Effect } from "effect";
import { match, P } from "ts-pattern";
import type {
	TApplicationRecord,
	TApplicationRepo,
} from "#/application/domain/application.ts";
import { toApplicationRecord } from "#/application/infrastructure/application-record.ts";
import type { TDb } from "#/platform/db/client.ts";
import { applicationCvs } from "#/platform/db/tables/application-cvs.ts";
import { applications } from "#/platform/db/tables/applications.ts";
import { dbActive } from "#/platform/db/transaction.ts";
import { EDatabase } from "#/shared/errors.ts";

export type TApplicationWorkerOps = Pick<
	TApplicationRepo,
	"markProcessing" | "markCompleted" | "markFailed" | "findStaleProcessing"
>;

export const selectCvRow = async (
	db: TDb,
	applicationId: string,
): Promise<typeof applicationCvs.$inferSelect | null> => {
	const activeDb = dbActive(db);
	const condition = eq(applicationCvs.applicationId, applicationId);
	const rows = await activeDb
		.select()
		.from(applicationCvs)
		.where(condition)
		.limit(1);
	const [cvRow] = rows;
	return cvRow ?? null;
};

export const applicationWorkerOpsOf = (db: TDb): TApplicationWorkerOps => {
	const markProcessing: TApplicationWorkerOps["markProcessing"] = (id) =>
		Effect.tryPromise({
			try: async () => {
				const activeDb = dbActive(db);
				const idMatch = eq(applications.id, id);
				const queuedMatch = eq(applications.status, APPLICATION_STATUS.QUEUED);
				const condition = and(idMatch, queuedMatch);
				const versionIncrement = sql`${applications.version} + 1`;
				const rows = await activeDb
					.update(applications)
					.set({
						status: APPLICATION_STATUS.PROCESSING,
						errorMessage: null,
						version: versionIncrement,
						updatedAt: new Date(),
					})
					.where(condition)
					.returning();
				const [updatedRow] = rows;
				return match(updatedRow)
					.with(P.nullish, async (): Promise<TApplicationRecord | null> => null)
					.otherwise(async (found): Promise<TApplicationRecord | null> => {
						const cvRow = await selectCvRow(db, found.id);
						return toApplicationRecord(found, cvRow);
					});
			},
			catch: (cause) => new EDatabase({ cause }),
		});

	const markCompleted: TApplicationWorkerOps["markCompleted"] = (id, data) =>
		Effect.tryPromise({
			try: async () => {
				const activeDb = dbActive(db);
				const condition = eq(applications.id, id);
				const versionIncrement = sql`${applications.version} + 1`;
				const rows = await activeDb
					.update(applications)
					.set({
						jobTitle: data.jobTitle,
						companyName: data.companyName,
						location: data.location,
						salaryMin: data.salaryMin,
						salaryMax: data.salaryMax,
						salaryCurrency: data.salaryCurrency,
						jobSummary: data.jobSummary,
						applyType: data.applyType,
						applyUrl: data.applyUrl,
						emailTo: data.emailTo,
						emailSubject: data.emailSubject,
						emailBody: data.emailBody,
						status: APPLICATION_STATUS.READY,
						errorMessage: null,
						version: versionIncrement,
						updatedAt: new Date(),
					})
					.where(condition)
					.returning();
				const [updatedRow] = rows;
				return match(updatedRow)
					.with(P.nullish, async (): Promise<TApplicationRecord | null> => null)
					.otherwise(async (found): Promise<TApplicationRecord | null> => {
						const cvRow = await selectCvRow(db, found.id);
						return toApplicationRecord(found, cvRow);
					});
			},
			catch: (cause) => new EDatabase({ cause }),
		});

	const markFailed: TApplicationWorkerOps["markFailed"] = (id, errorMessage) =>
		Effect.tryPromise({
			try: async () => {
				const activeDb = dbActive(db);
				const condition = eq(applications.id, id);
				const versionIncrement = sql`${applications.version} + 1`;
				const rows = await activeDb
					.update(applications)
					.set({
						status: APPLICATION_STATUS.FAILED,
						errorMessage,
						version: versionIncrement,
						updatedAt: new Date(),
					})
					.where(condition)
					.returning();
				const [updatedRow] = rows;
				return match(updatedRow)
					.with(P.nullish, async (): Promise<TApplicationRecord | null> => null)
					.otherwise(async (found): Promise<TApplicationRecord | null> => {
						const cvRow = await selectCvRow(db, found.id);
						return toApplicationRecord(found, cvRow);
					});
			},
			catch: (cause) => new EDatabase({ cause }),
		});

	const findStaleProcessing: TApplicationWorkerOps["findStaleProcessing"] = (
		cutoff,
	) =>
		Effect.tryPromise({
			try: async () => {
				const activeDb = dbActive(db);
				const processingMatch = eq(
					applications.status,
					APPLICATION_STATUS.PROCESSING,
				);
				const staleMatch = lt(applications.updatedAt, cutoff);
				const condition = and(processingMatch, staleMatch);
				const joinCondition = eq(applicationCvs.applicationId, applications.id);
				const orderCondition = asc(applications.updatedAt);
				const rows = await activeDb
					.select({
						application: applications,
						cv: applicationCvs,
					})
					.from(applications)
					.leftJoin(applicationCvs, joinCondition)
					.where(condition)
					.orderBy(orderCondition);
				return A.map(rows, (row) =>
					toApplicationRecord(row.application, row.cv),
				);
			},
			catch: (cause) => new EDatabase({ cause }),
		});

	return {
		markProcessing,
		markCompleted,
		markFailed,
		findStaleProcessing,
	};
};
