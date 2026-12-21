import { CV_TEMPLATE_KEY } from "@app/schemas";
import { Effect, Layer } from "effect";
import { describe, expect, it, vi } from "vitest";
import { cvTemplateCreate } from "#/cv-template/application/cv-template-create.ts";
import { cvTemplateDelete } from "#/cv-template/application/cv-template-delete.ts";
import { cvTemplateGet } from "#/cv-template/application/cv-template-get.ts";
import { cvTemplateList } from "#/cv-template/application/cv-template-list.ts";
import { cvTemplateEnsureDefault } from "#/cv-template/application/cv-template-seed.ts";
import { cvTemplateUpdate } from "#/cv-template/application/cv-template-update.ts";
import {
	CvTemplateRepo,
	type TCvTemplateRepo,
	type TCvTemplateRepoId,
	type TCvTemplateRow,
} from "#/cv-template/domain/cv-template.ts";
import { EConflict, ENotFound } from "#/shared/errors.ts";

const TEMPLATE_ID = "11111111-1111-4111-8111-111111111111";
const SECOND_TEMPLATE_ID = "22222222-2222-4222-8222-222222222222";
const FIXED_DATE = new Date("2026-02-01T08:00:00.000Z");

const createFakeTemplateLayer = (
	initialRows: readonly TCvTemplateRow[],
	overrides?: Partial<TCvTemplateRepo>,
): { layer: Layer.Layer<TCvTemplateRepoId>; rows: TCvTemplateRow[] } => {
	const rows: TCvTemplateRow[] = initialRows.map((row) => ({ ...row }));

	const baseRepo: TCvTemplateRepo = {
		listActive: () => Effect.sync(() => rows.filter((row) => row.isActive)),
		listAll: () => Effect.sync(() => [...rows]),
		findById: (id) =>
			Effect.sync(() => {
				const found = rows.find((row) => row.id === id);
				return found ? { ...found } : null;
			}),
		findByKey: (key) =>
			Effect.sync(() => {
				const found = rows.find((row) => row.key === key);
				return found ? { ...found } : null;
			}),
		create: (input) =>
			Effect.gen(function* () {
				const existing = rows.find((row) => row.key === input.key);
				const isKeyTaken = !!existing;
				if (isKeyTaken) {
					const conflictError = new EConflict({
						message: "CV template key already exists",
					});
					return yield* conflictError;
				}
				const created: TCvTemplateRow = {
					id: SECOND_TEMPLATE_ID,
					key: input.key,
					name: input.name,
					description: input.description,
					thumbnailFilePath: input.thumbnailFilePath,
					isActive: input.isActive,
					isDefault: input.isDefault,
					version: 1,
					createdAt: FIXED_DATE,
					updatedAt: FIXED_DATE,
				};
				rows.push(created);
				return { ...created };
			}),
		updateById: (input) =>
			Effect.sync(() => {
				const targetIndex = rows.findIndex((row) => row.id === input.id);
				const isMissing = targetIndex === -1;
				if (isMissing) {
					return null;
				}
				const existing = rows[targetIndex];
				const isRowMissing = !existing;
				if (isRowMissing) {
					return null;
				}
				const updated: TCvTemplateRow = {
					...existing,
					name: input.name ?? existing.name,
					description: input.description ?? existing.description,
					isActive: input.isActive ?? existing.isActive,
					isDefault: input.isDefault ?? existing.isDefault,
					thumbnailFilePath:
						input.thumbnailFilePath ?? existing.thumbnailFilePath,
					updatedAt: new Date("2026-02-02T09:00:00.000Z"),
				};
				rows[targetIndex] = updated;
				return { ...updated };
			}),
		deleteById: (id) =>
			Effect.sync(() => {
				const targetIndex = rows.findIndex((row) => row.id === id);
				const isMissing = targetIndex === -1;
				if (isMissing) {
					return false;
				}
				rows.splice(targetIndex, 1);
				return true;
			}),
	};

	const repo = CvTemplateRepo.of({
		...baseRepo,
		...overrides,
	});

	return {
		layer: Layer.succeed(CvTemplateRepo, repo),
		rows,
	};
};

describe("cv-template application", () => {
	const sampleRow: TCvTemplateRow = {
		id: TEMPLATE_ID,
		key: CV_TEMPLATE_KEY.GENERAL_ATS,
		name: "General ATS",
		description: "Standard ATS-friendly resume template",
		thumbnailFilePath: null,
		isActive: true,
		isDefault: true,
		version: 1,
		createdAt: FIXED_DATE,
		updatedAt: FIXED_DATE,
	};

	it("lists templates with ISO timestamps", async () => {
		const fake = createFakeTemplateLayer([sampleRow]);
		const effect = cvTemplateList().pipe(Effect.provide(fake.layer));
		const result = await Effect.runPromise(effect);

		expect(result).toEqual([
			{
				id: TEMPLATE_ID,
				key: CV_TEMPLATE_KEY.GENERAL_ATS,
				name: "General ATS",
				description: "Standard ATS-friendly resume template",
				isActive: true,
				createdAt: FIXED_DATE.toISOString(),
				updatedAt: FIXED_DATE.toISOString(),
			},
		]);
	});

	it("gets a template by id and fails when missing", async () => {
		const fake = createFakeTemplateLayer([sampleRow]);

		const foundEffect = cvTemplateGet({ id: TEMPLATE_ID }).pipe(
			Effect.provide(fake.layer),
		);
		const foundResult = await Effect.runPromise(foundEffect);
		expect(foundResult.id).toBe(TEMPLATE_ID);

		const missingEffect = cvTemplateGet({ id: SECOND_TEMPLATE_ID }).pipe(
			Effect.provide(fake.layer),
			Effect.flip,
		);
		const missingError = await Effect.runPromise(missingEffect);
		expect(missingError).toBeInstanceOf(ENotFound);
	});

	it("creates a template and rejects duplicate key", async () => {
		const fake = createFakeTemplateLayer([sampleRow]);

		const createEffect = cvTemplateCreate({
			key: "modern-clean",
			name: "Modern Clean",
			description: "Clean modern layout",
			htmlContent: "<html></html>",
			isActive: true,
		}).pipe(Effect.provide(fake.layer));
		const created = await Effect.runPromise(createEffect);
		expect(created.key).toBe("modern-clean");
		expect(created.createdAt).toBe(FIXED_DATE.toISOString());

		const duplicateEffect = cvTemplateCreate({
			key: CV_TEMPLATE_KEY.GENERAL_ATS,
			name: "Duplicate",
			htmlContent: "<html></html>",
			isActive: true,
		}).pipe(Effect.provide(fake.layer), Effect.flip);
		const duplicateError = await Effect.runPromise(duplicateEffect);
		expect(duplicateError).toBeInstanceOf(EConflict);
	});

	it("updates a template and fails when missing", async () => {
		const fake = createFakeTemplateLayer([sampleRow]);

		const updateEffect = cvTemplateUpdate({
			id: TEMPLATE_ID,
			name: "General ATS v2",
			isActive: false,
		}).pipe(Effect.provide(fake.layer));
		const updated = await Effect.runPromise(updateEffect);
		expect(updated.name).toBe("General ATS v2");
		expect(updated.isActive).toBe(false);
		expect(updated.updatedAt).toBe("2026-02-02T09:00:00.000Z");

		const missingEffect = cvTemplateUpdate({
			id: SECOND_TEMPLATE_ID,
			name: "Missing",
		}).pipe(Effect.provide(fake.layer), Effect.flip);
		const missingError = await Effect.runPromise(missingEffect);
		expect(missingError).toBeInstanceOf(ENotFound);
	});

	it("deletes a template and fails when missing", async () => {
		const fake = createFakeTemplateLayer([sampleRow]);

		const deleteEffect = cvTemplateDelete({ id: TEMPLATE_ID }).pipe(
			Effect.provide(fake.layer),
		);
		const deleted = await Effect.runPromise(deleteEffect);
		expect(deleted).toEqual({ id: TEMPLATE_ID });
		expect(fake.rows).toHaveLength(0);

		const missingEffect = cvTemplateDelete({ id: TEMPLATE_ID }).pipe(
			Effect.provide(fake.layer),
			Effect.flip,
		);
		const missingError = await Effect.runPromise(missingEffect);
		expect(missingError).toBeInstanceOf(ENotFound);
	});

	it("ensures default template idempotently and handles conflict race", async () => {
		const fake = createFakeTemplateLayer([]);

		const firstEffect = cvTemplateEnsureDefault().pipe(
			Effect.provide(fake.layer),
		);
		const firstResult = await Effect.runPromise(firstEffect);
		expect(firstResult.key).toBe(CV_TEMPLATE_KEY.GENERAL_ATS);
		expect(fake.rows).toHaveLength(1);

		const secondEffect = cvTemplateEnsureDefault().pipe(
			Effect.provide(fake.layer),
		);
		const secondResult = await Effect.runPromise(secondEffect);
		expect(secondResult.key).toBe(CV_TEMPLATE_KEY.GENERAL_ATS);
		expect(fake.rows).toHaveLength(1);

		const findMock = vi
			.fn()
			.mockReturnValueOnce(Effect.succeed(null))
			.mockReturnValueOnce(Effect.succeed(sampleRow));
		const conflictError = new EConflict({
			message: "CV template key already exists",
		});
		const raceFake = createFakeTemplateLayer([], {
			findByKey: findMock,
			create: vi.fn().mockReturnValue(Effect.fail(conflictError)),
		});
		const raceEffect = cvTemplateEnsureDefault().pipe(
			Effect.provide(raceFake.layer),
		);
		const raceResult = await Effect.runPromise(raceEffect);
		expect(raceResult.id).toBe(TEMPLATE_ID);
		expect(findMock).toHaveBeenCalledTimes(2);
	});
});
