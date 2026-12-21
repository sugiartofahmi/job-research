import { asc, eq } from "drizzle-orm";
import { Effect, Layer } from "effect";
import {
	CvTemplateRepo,
	type TCvTemplateRepo,
} from "#/cv-template/domain/cv-template.ts";
import { DbService } from "#/platform/db/db-service.ts";
import { cvTemplates } from "#/platform/db/tables/cv-templates.ts";
import { dbActive } from "#/platform/db/transaction.ts";
import { isUniqueViolation } from "#/platform/db/unique-violation.ts";
import { EConflict, EDatabase } from "#/shared/errors.ts";

export const cvTemplateRepoLayer = Layer.effect(
	CvTemplateRepo,
	Effect.gen(function* () {
		const { db } = yield* DbService;

		const listActive: TCvTemplateRepo["listActive"] = () =>
			Effect.tryPromise({
				try: () => {
					const activeDb = dbActive(db);
					const activeFilter = eq(cvTemplates.isActive, true);
					const createdAtAsc = asc(cvTemplates.createdAt);
					return activeDb
						.select()
						.from(cvTemplates)
						.where(activeFilter)
						.orderBy(createdAtAsc);
				},
				catch: (cause) => new EDatabase({ cause }),
			});

		const listAll: TCvTemplateRepo["listAll"] = () =>
			Effect.tryPromise({
				try: () => {
					const activeDb = dbActive(db);
					const createdAtAsc = asc(cvTemplates.createdAt);
					return activeDb.select().from(cvTemplates).orderBy(createdAtAsc);
				},
				catch: (cause) => new EDatabase({ cause }),
			});

		const findById: TCvTemplateRepo["findById"] = (id) =>
			Effect.tryPromise({
				try: async () => {
					const activeDb = dbActive(db);
					const idFilter = eq(cvTemplates.id, id);
					const [row] = await activeDb
						.select()
						.from(cvTemplates)
						.where(idFilter)
						.limit(1);
					return row ?? null;
				},
				catch: (cause) => new EDatabase({ cause }),
			});

		const findByKey: TCvTemplateRepo["findByKey"] = (key) =>
			Effect.tryPromise({
				try: async () => {
					const activeDb = dbActive(db);
					const keyFilter = eq(cvTemplates.key, key);
					const [row] = await activeDb
						.select()
						.from(cvTemplates)
						.where(keyFilter)
						.limit(1);
					return row ?? null;
				},
				catch: (cause) => new EDatabase({ cause }),
			});

		const create: TCvTemplateRepo["create"] = (input) =>
			Effect.tryPromise({
				try: async () => {
					const activeDb = dbActive(db);
					const [row] = await activeDb
						.insert(cvTemplates)
						.values({
							key: input.key,
							name: input.name,
							description: input.description,
							thumbnailFilePath: input.thumbnailFilePath,
							isActive: input.isActive,
							isDefault: input.isDefault,
						})
						.returning();
					const isRowMissing = !row;
					if (isRowMissing) {
						throw new Error("CV template insert returned no rows");
					}
					return row;
				},
				catch: (cause) =>
					isUniqueViolation(cause)
						? new EConflict({ message: "CV template key already exists" })
						: new EDatabase({ cause }),
			});

		const updateById: TCvTemplateRepo["updateById"] = (input) =>
			Effect.tryPromise({
				try: async () => {
					const activeDb = dbActive(db);
					const idFilter = eq(cvTemplates.id, input.id);
					const updatedAt = new Date();
					const [row] = await activeDb
						.update(cvTemplates)
						.set({
							name: input.name,
							description: input.description,
							thumbnailFilePath: input.thumbnailFilePath,
							isActive: input.isActive,
							isDefault: input.isDefault,
							updatedAt,
						})
						.where(idFilter)
						.returning();
					return row ?? null;
				},
				catch: (cause) => new EDatabase({ cause }),
			});

		const deleteById: TCvTemplateRepo["deleteById"] = (id) =>
			Effect.tryPromise({
				try: async () => {
					const activeDb = dbActive(db);
					const idFilter = eq(cvTemplates.id, id);
					const deletedRows = await activeDb
						.delete(cvTemplates)
						.where(idFilter)
						.returning({ id: cvTemplates.id });
					return deletedRows.length > 0;
				},
				catch: (cause) => new EDatabase({ cause }),
			});

		return CvTemplateRepo.of({
			listActive,
			listAll,
			findById,
			findByKey,
			create,
			updateById,
			deleteById,
		});
	}),
);
