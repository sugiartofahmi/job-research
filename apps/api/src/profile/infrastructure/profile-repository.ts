import { eq } from "drizzle-orm";
import { Effect, Layer } from "effect";
import { DbService } from "#/platform/db/db-service.ts";
import { profiles } from "#/platform/db/tables/profiles.ts";
import { dbActive } from "#/platform/db/transaction.ts";
import {
	ProfileRepo,
	type TProfileRecord,
	type TProfileRepo,
} from "#/profile/domain/profile.ts";
import { EDatabase } from "#/shared/errors.ts";

const toProfileRecord = (
	row: typeof profiles.$inferSelect,
): TProfileRecord => ({
	id: row.id,
	userId: row.userId,
	fullName: row.fullName,
	headline: row.headline,
	email: row.email,
	phone: row.phone,
	location: row.location,
	links: [...row.links],
	summary: row.summary,
	skills: [...row.skills],
	experiences: [...row.experiences],
	projects: [...row.projects],
	education: [...row.education],
	awards: [...row.awards],
	certifications: [...row.certifications],
	sourcePdfFilePath: row.sourcePdfFilePath,
	createdAt: row.createdAt,
	updatedAt: row.updatedAt,
});

export const profileRepoLayer = Layer.effect(
	ProfileRepo,
	Effect.gen(function* () {
		const { db } = yield* DbService;

		const findByUserId: TProfileRepo["findByUserId"] = (userId) =>
			Effect.tryPromise({
				try: async () => {
					const userFilter = eq(profiles.userId, userId);
					const rows = await dbActive(db)
						.select()
						.from(profiles)
						.where(userFilter)
						.limit(1);
					const foundRecord = rows[0];
					const isRecordMissing = !foundRecord;
					if (isRecordMissing) {
						return null;
					}
					return toProfileRecord(foundRecord);
				},
				catch: (cause) => new EDatabase({ cause }),
			});

		const upsertByUserId: TProfileRepo["upsertByUserId"] = (userId, data) =>
			Effect.tryPromise({
				try: async () => {
					const now = new Date();
					const profileValues = {
						fullName: data.fullName,
						headline: data.headline,
						email: data.email,
						phone: data.phone,
						location: data.location,
						links: data.links,
						summary: data.summary,
						skills: data.skills,
						experiences: data.experiences,
						projects: data.projects,
						education: data.education,
						awards: data.awards,
						certifications: data.certifications,
						sourcePdfFilePath: data.sourcePdfFilePath,
						updatedAt: now,
					};
					const upsertedRows = await dbActive(db)
						.insert(profiles)
						.values({
							userId,
							...profileValues,
						})
						.onConflictDoUpdate({
							target: profiles.userId,
							set: profileValues,
						})
						.returning();
					const upsertedRecord = upsertedRows[0];
					const isUpsertMissing = !upsertedRecord;
					if (isUpsertMissing) {
						throw new Error("Profile upsert returned no rows");
					}
					return toProfileRecord(upsertedRecord);
				},
				catch: (cause) => new EDatabase({ cause }),
			});

		return ProfileRepo.of({
			findByUserId,
			upsertByUserId,
		});
	}),
);
