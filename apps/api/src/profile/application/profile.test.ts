import type { TCvContent } from "@app/schemas";
import { Effect, Layer } from "effect";
import { describe, expect, it, vi } from "vitest";
import { CvTemplateRepo, type TCvTemplateRepoId } from "#/cv-template/index.ts";
import { profileGet } from "#/profile/application/profile-get.ts";
import { profilePreviewCv } from "#/profile/application/profile-preview-cv.ts";
import { profileUpsert } from "#/profile/application/profile-upsert.ts";
import { ProfileRepo, type TProfileRecord } from "#/profile/domain/profile.ts";
import { ENotFound } from "#/shared/errors.ts";

describe("Profile Application", () => {
	it("gets and upserts profile correctly", async () => {
		const mockStore = new Map<string, TProfileRecord>();

		const fakeProfileRepo = ProfileRepo.of({
			findByUserId: (userId) =>
				Effect.sync(() => {
					const record = mockStore.get(userId);
					const isRecordMissing = record === undefined;
					if (isRecordMissing) {
						return null;
					}
					return record;
				}),
			upsertByUserId: (userId, data) =>
				Effect.sync(() => {
					const existing = mockStore.get(userId);
					const now = new Date();
					const id = existing
						? existing.id
						: "11111111-1111-4111-8111-111111111111";
					const createdAt = existing ? existing.createdAt : now;
					const updated: TProfileRecord = {
						id,
						userId,
						...data,
						createdAt,
						updatedAt: now,
					};
					mockStore.set(userId, updated);
					return updated;
				}),
		});

		const testLayer = Layer.succeed(ProfileRepo, fakeProfileRepo);

		const sampleCv: TCvContent = {
			fullName: "John Doe",
			headline: "Software Engineer",
			email: "john@example.com",
			phone: "1234567890",
			location: "New York",
			links: [],
			summary: "Experienced engineer",
			skills: [],
			experiences: [],
			projects: [],
			education: [],
			awards: [],
			certifications: [],
		};

		const initialGetProgram = profileGet("user-1");
		const initialGetEffect = Effect.provide(initialGetProgram, testLayer);
		const getResult = await Effect.runPromise(initialGetEffect);
		expect(getResult.userId).toBe("user-1");
		expect(getResult.fullName).toBe("");

		const upsertProgram = profileUpsert("user-1", {
			cvContent: sampleCv,
			linkedinUrl: "https://linkedin.com/in/johndoe",
		});
		const upsertEffect = Effect.provide(upsertProgram, testLayer);
		const upsertResult = await Effect.runPromise(upsertEffect);
		expect(upsertResult.fullName).toBe("John Doe");
		expect(upsertResult.headline).toBe("Software Engineer");
		expect(upsertResult.linkedinUrl).toBe("https://linkedin.com/in/johndoe");

		const updatedGetProgram = profileGet("user-1");
		const updatedGetEffect = Effect.provide(updatedGetProgram, testLayer);
		const getUpdatedResult = await Effect.runPromise(updatedGetEffect);
		expect(getUpdatedResult.fullName).toBe("John Doe");
		expect(getUpdatedResult.cvContent.fullName).toBe("John Doe");
	});

	it("previews existing CV template and fails when missing", async () => {
		const now = new Date("2026-01-01T00:00:00.000Z");
		const templateRow = {
			id: "11111111-1111-4111-8111-111111111111",
			key: "general-ats",
			name: "General ATS",
			description: "Standard ATS template",
			thumbnailFilePath: null,
			isActive: true,
			isDefault: true,
			version: 1,
			createdAt: now,
			updatedAt: now,
		};

		const fakeTemplateRepo = CvTemplateRepo.of({
			listActive: vi.fn().mockReturnValue(Effect.succeed([templateRow])),
			listAll: vi.fn().mockReturnValue(Effect.succeed([templateRow])),
			findById: vi.fn().mockImplementation((id: string) => {
				const isMatch = id === templateRow.id;
				return Effect.succeed(isMatch ? templateRow : null);
			}),
			findByKey: vi.fn().mockReturnValue(Effect.succeed(templateRow)),
			create: vi.fn().mockReturnValue(Effect.succeed(templateRow)),
			updateById: vi.fn().mockReturnValue(Effect.succeed(templateRow)),
			deleteById: vi.fn().mockReturnValue(Effect.succeed(true)),
		});

		const templateLayer: Layer.Layer<TCvTemplateRepoId> = Layer.succeed(
			CvTemplateRepo,
			fakeTemplateRepo,
		);

		const previewProgram = profilePreviewCv(templateRow.id);
		const previewEffect = Effect.provide(previewProgram, templateLayer);
		const previewResult = await Effect.runPromise(previewEffect);
		expect(previewResult.id).toBe(templateRow.id);
		expect(previewResult.key).toBe("general-ats");

		const missingProgram = profilePreviewCv("missing-id");
		const providedMissing = Effect.provide(missingProgram, templateLayer);
		const missingEffect = Effect.flip(providedMissing);
		const missingError = await Effect.runPromise(missingEffect);
		expect(missingError).toBeInstanceOf(ENotFound);
	});
});
