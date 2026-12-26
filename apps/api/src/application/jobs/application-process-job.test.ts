import { AI_ERROR_CODE, AiError } from "@app/ai";
import {
	APPLICATION_APPLY_TYPE,
	APPLICATION_CV_STATUS,
	APPLICATION_SOURCE,
	APPLICATION_STATUS,
	CREDIT_COST,
	CREDIT_REFERENCE_TYPE,
	CREDIT_TRANSACTION_CATEGORY,
	CREDIT_TRANSACTION_TYPE,
	CV_TEMPLATE_KEY,
	type TCvContent,
} from "@app/schemas";
import { CHALLENGE_VENDOR, PAGE_CLASSIFICATION } from "@app/scraper";
import type { TStorage } from "@app/storage";
import { Effect, Layer, ManagedRuntime } from "effect";
import { describe, expect, it, vi } from "vitest";
import type { TExtractedJob } from "#/application/application/application-extract-job-posting.ts";
import type { TGeneratedCvAndEmail } from "#/application/application/application-generate-cv-and-email.ts";
import {
	ApplicationRepo,
	type TApplicationCvRecord,
	type TApplicationRecord,
	type TApplicationRepo,
	type TApplicationRepoId,
} from "#/application/domain/application.ts";
import {
	applicationProcessExecute,
	applicationProcessJob,
	type TApplicationProcessLogger,
	type TApplicationProcessServices,
} from "#/application/jobs/application-process-job.ts";
import {
	CreditRepo,
	type TCreditAccountRow,
	type TCreditRepo,
	type TCreditRepoId,
	type TCreditTransactionRow,
} from "#/credit/index.ts";
import {
	CvTemplateRepo,
	type TCvTemplateRepo,
	type TCvTemplateRepoId,
	type TCvTemplateRow,
} from "#/cv-template/index.ts";
import {
	StorageService,
	type TStorageServiceId,
} from "#/platform/storage/storage-service.ts";
import {
	ProfileRepo,
	type TProfileRecord,
	type TProfileRepoId,
} from "#/profile/index.ts";
import { EConflict } from "#/shared/errors.ts";

const USER_ID = "user-123";
const APPLICATION_ID = "11111111-1111-4111-8111-111111111111";
const TEMPLATE_ID = "22222222-2222-4222-8222-222222222222";
const PROFILE_ID = "33333333-3333-4333-8333-333333333333";
const CREDIT_ID = "44444444-4444-4444-8444-444444444444";
const CV_RECORD_ID = "55555555-5555-4555-8555-555555555555";
const TRANSACTION_ID = "66666666-6666-4666-8666-666666666666";
const FIXED_DATE = new Date("2026-01-15T10:30:00.000Z");
const JOB_URL = "https://example.com/jobs/backend-engineer";

const createSampleCvContent = (): TCvContent => ({
	fullName: "Jane Doe",
	headline: "Senior Backend Engineer",
	email: "jane@example.com",
	phone: "+1-555-0100",
	location: "Remote",
	links: [],
	summary: "Backend systems engineer with TypeScript and PostgreSQL expertise.",
	skills: [{ category: "Backend", items: ["TypeScript", "PostgreSQL"] }],
	experiences: [],
	projects: [],
	education: [],
	awards: [],
	certifications: [],
});

const createSampleProfile = (): TProfileRecord => ({
	id: PROFILE_ID,
	userId: USER_ID,
	sourcePdfFilePath: null,
	createdAt: FIXED_DATE,
	updatedAt: FIXED_DATE,
	...createSampleCvContent(),
});

const createSampleTemplate = (): TCvTemplateRow => ({
	id: TEMPLATE_ID,
	key: CV_TEMPLATE_KEY.GENERAL_ATS,
	name: "General ATS",
	description: "Standard ATS template",
	thumbnailFilePath: null,
	isActive: true,
	isDefault: true,
	version: 1,
	createdAt: FIXED_DATE,
	updatedAt: FIXED_DATE,
});

const createSampleApplication = (
	status: TApplicationRecord["status"] = APPLICATION_STATUS.QUEUED,
): TApplicationRecord => ({
	id: APPLICATION_ID,
	userId: USER_ID,
	jobSearchId: null,
	source: APPLICATION_SOURCE.MANUAL,
	jobUrl: JOB_URL,
	jobTitle: "",
	companyName: "",
	location: "",
	salaryMin: null,
	salaryMax: null,
	salaryCurrency: null,
	jobSummary: "",
	applyType: APPLICATION_APPLY_TYPE.FORM,
	applyUrl: null,
	emailTo: "",
	emailSubject: "",
	emailBody: "",
	status,
	errorMessage: null,
	appliedAt: null,
	version: 1,
	createdAt: FIXED_DATE,
	updatedAt: FIXED_DATE,
	cv: null,
});

type TFakeTestHarness = {
	readonly layer: Layer.Layer<TApplicationProcessServices>;
	readonly state: {
		application: TApplicationRecord | null;
		cv: TApplicationCvRecord | null;
		account: TCreditAccountRow;
		transactions: TCreditTransactionRow[];
		uploadedObjects: Map<
			string,
			{ readonly bytes: Uint8Array; readonly contentType: string }
		>;
	};
};

const createFakeLogger = (): TApplicationProcessLogger => ({
	info: vi.fn(),
	error: vi.fn(),
});

const createFakeTestHarness = (
	initialStatus: TApplicationRecord["status"] = APPLICATION_STATUS.QUEUED,
	initialBalance = 3,
): TFakeTestHarness => {
	const state: TFakeTestHarness["state"] = {
		application: createSampleApplication(initialStatus),
		cv: null,
		account: {
			id: CREDIT_ID,
			userId: USER_ID,
			balance: initialBalance,
			createdAt: FIXED_DATE,
			updatedAt: FIXED_DATE,
		},
		transactions: [],
		uploadedObjects: new Map(),
	};

	const applicationRepoImpl: TApplicationRepo = {
		create: () => Effect.die("unused"),
		createMany: () => Effect.die("unused"),
		listByUser: () => Effect.succeed({ items: [], total: 0 }),
		listByUserAndStatus: () => Effect.succeed({ items: [], total: 0 }),
		findById: () => Effect.succeed(state.application),
		findByIdAndUserId: () => Effect.succeed(state.application),
		updateStatus: () => Effect.succeed(state.application),
		updateStatusWithVersion: () => Effect.succeed(state.application),
		upsertCv: (data) =>
			Effect.sync(() => {
				const record: TApplicationCvRecord = {
					id: CV_RECORD_ID,
					applicationId: data.applicationId,
					userId: data.userId,
					templateId: data.templateId,
					content: data.content,
					texFilePath: data.texFilePath,
					pdfFilePath: data.pdfFilePath,
					status: data.status,
					errorMessage: data.errorMessage,
					version: 1,
					createdAt: FIXED_DATE,
					updatedAt: FIXED_DATE,
				};
				state.cv = record;
				const currentApplication = state.application;
				const hasApplication = !!currentApplication;
				if (hasApplication) {
					state.application = { ...currentApplication, cv: record };
				}
				return record;
			}),
		updateCvPaths: (input) =>
			Effect.sync(() => {
				const currentCv = state.cv;
				const isMissingCv = !currentCv;
				if (isMissingCv) {
					return null;
				}
				const updated: TApplicationCvRecord = {
					...currentCv,
					templateId: input.templateId,
					texFilePath: input.texFilePath,
					pdfFilePath: input.pdfFilePath,
					status: input.status,
					errorMessage: null,
					version: currentCv.version + 1,
					updatedAt: new Date(),
				};
				state.cv = updated;
				const currentApplication = state.application;
				const hasApplication = !!currentApplication;
				if (hasApplication) {
					state.application = { ...currentApplication, cv: updated };
				}
				return updated;
			}),
		updateCvStatus: (input) =>
			Effect.sync(() => {
				const currentCv = state.cv;
				const isMissingCv = !currentCv;
				if (isMissingCv) {
					return null;
				}
				const updated: TApplicationCvRecord = {
					...currentCv,
					status: input.status,
					errorMessage: input.errorMessage,
					version: currentCv.version + 1,
					updatedAt: new Date(),
				};
				state.cv = updated;
				const currentApplication = state.application;
				const hasApplication = !!currentApplication;
				if (hasApplication) {
					state.application = { ...currentApplication, cv: updated };
				}
				return updated;
			}),
		removeByIdAndUserId: () => Effect.succeed(false),
		markProcessing: (id) =>
			Effect.sync(() => {
				const currentApplication = state.application;
				const isMissingApp = !currentApplication;
				if (isMissingApp) {
					return null;
				}
				const isSameId = currentApplication.id === id;
				const isQueued =
					currentApplication.status === APPLICATION_STATUS.QUEUED;
				const isClaimable = isSameId && isQueued;
				const isUnclaimable = !isClaimable;
				if (isUnclaimable) {
					return null;
				}
				const updated: TApplicationRecord = {
					...currentApplication,
					status: APPLICATION_STATUS.PROCESSING,
					errorMessage: null,
					version: currentApplication.version + 1,
					updatedAt: new Date(),
				};
				state.application = updated;
				return updated;
			}),
		markCompleted: (id, data) =>
			Effect.sync(() => {
				const currentApplication = state.application;
				const isMissingApp = !currentApplication;
				if (isMissingApp) {
					return null;
				}
				const isDifferentId = currentApplication.id !== id;
				if (isDifferentId) {
					return null;
				}
				const updated: TApplicationRecord = {
					...currentApplication,
					...data,
					status: APPLICATION_STATUS.READY,
					errorMessage: null,
					version: currentApplication.version + 1,
					updatedAt: new Date(),
				};
				state.application = updated;
				return updated;
			}),
		markFailed: (id, errorMessage) =>
			Effect.sync(() => {
				const currentApplication = state.application;
				const isMissingApp = !currentApplication;
				if (isMissingApp) {
					return null;
				}
				const isDifferentId = currentApplication.id !== id;
				if (isDifferentId) {
					return null;
				}
				const updated: TApplicationRecord = {
					...currentApplication,
					status: APPLICATION_STATUS.FAILED,
					errorMessage,
					version: currentApplication.version + 1,
					updatedAt: new Date(),
				};
				state.application = updated;
				return updated;
			}),
		findStaleProcessing: () => Effect.succeed([]),
		listNotesByApplicationId: () => Effect.succeed([]),
		addNote: () => Effect.die("unused"),
		deleteNoteById: () => Effect.succeed(false),
	};

	const profileRepoImpl: Parameters<typeof ProfileRepo.of>[0] = {
		findByUserId: (userId: string) =>
			Effect.sync(() => {
				const isMatch = userId === USER_ID;
				return isMatch ? createSampleProfile() : null;
			}),
		upsertByUserId: () => Effect.die("unused"),
	};

	const cvTemplateRepoImpl: TCvTemplateRepo = {
		listActive: () =>
			Effect.sync(() => {
				const template = createSampleTemplate();
				return [template];
			}),
		listAll: () =>
			Effect.sync(() => {
				const template = createSampleTemplate();
				return [template];
			}),
		findById: () =>
			Effect.sync(() => {
				return createSampleTemplate();
			}),
		findByKey: (key) =>
			Effect.sync(() => {
				const isMatch = key === CV_TEMPLATE_KEY.GENERAL_ATS;
				return isMatch ? createSampleTemplate() : null;
			}),
		create: () => Effect.die("unused"),
		updateById: () => Effect.succeed(null),
		deleteById: () => Effect.succeed(false),
	};

	const creditRepoImpl: TCreditRepo = {
		findAccountByUserId: (userId) =>
			Effect.sync(() => {
				const isMatch = state.account.userId === userId;
				return isMatch ? { ...state.account } : null;
			}),
		createAccount: () => {
			const conflictError = new EConflict({ message: "Already exists" });
			return Effect.fail(conflictError);
		},
		applyBalanceDelta: (userId, delta) =>
			Effect.sync(() => {
				const isDifferentUser = state.account.userId !== userId;
				if (isDifferentUser) {
					return null;
				}
				const nextBalance = state.account.balance + delta;
				const updated: TCreditAccountRow = {
					...state.account,
					balance: nextBalance,
					updatedAt: new Date(),
				};
				state.account = updated;
				return updated;
			}),
		atomicDeductBalance: () => Effect.succeed(null),
		atomicAddBalance: () => Effect.succeed(null),
		insertTransaction: (input) =>
			Effect.sync(() => {
				const row: TCreditTransactionRow = {
					id: TRANSACTION_ID,
					creditId: input.creditId,
					userId: input.userId,
					type: input.type,
					amount: input.amount,
					balanceAfter: input.balanceAfter,
					category: input.category,
					referenceType: input.referenceType ?? null,
					referenceId: input.referenceId ?? null,
					createdBy: input.createdBy ?? null,
					createdAt: FIXED_DATE,
					updatedAt: FIXED_DATE,
				};
				state.transactions.push(row);
				return row;
			}),
		listTransactionsByUserId: () => Effect.succeed({ items: [], total: 0 }),
	};

	const storageImpl: TStorage = {
		put: async (key, body, contentType) => {
			const isStringBody = typeof body === "string";
			const encoder = new TextEncoder();
			const bytes = isStringBody ? encoder.encode(body) : new Uint8Array(body);
			state.uploadedObjects.set(key, { bytes, contentType });
		},
		get: async () => null,
		remove: async () => undefined,
		getUrl: async (key) => `https://storage.test/${key}`,
	};

	const appService = ApplicationRepo.of(applicationRepoImpl);
	const appLayer: Layer.Layer<TApplicationRepoId> = Layer.succeed(
		ApplicationRepo,
		appService,
	);
	const profileService = ProfileRepo.of(profileRepoImpl);
	const profileLayer: Layer.Layer<TProfileRepoId> = Layer.succeed(
		ProfileRepo,
		profileService,
	);
	const templateService = CvTemplateRepo.of(cvTemplateRepoImpl);
	const templateLayer: Layer.Layer<TCvTemplateRepoId> = Layer.succeed(
		CvTemplateRepo,
		templateService,
	);
	const creditService = CreditRepo.of(creditRepoImpl);
	const creditLayer: Layer.Layer<TCreditRepoId> = Layer.succeed(
		CreditRepo,
		creditService,
	);
	const storageServiceValue = StorageService.of({ storage: storageImpl });
	const storageLayer: Layer.Layer<TStorageServiceId> = Layer.succeed(
		StorageService,
		storageServiceValue,
	);

	const layer = Layer.mergeAll(
		appLayer,
		profileLayer,
		templateLayer,
		creditLayer,
		storageLayer,
	);

	return { layer, state };
};

describe("applicationProcessJob", () => {
	it("marks application failed and refunds credits on a non-job page", async (): Promise<void> => {
		const harness = createFakeTestHarness(APPLICATION_STATUS.QUEUED, 3);
		const testRuntime = ManagedRuntime.make(harness.layer);

		const scrapePage = vi.fn().mockResolvedValue({
			url: JOB_URL,
			finalUrl: "https://example.com/login",
			status: 200,
			html: "<html><body>Sign in to continue</body></html>",
			vendor: CHALLENGE_VENDOR.NONE,
			cookies: [],
			normalized: {
				pageTitle: "Login",
				markdown: "Sign in to view this page",
				mailtoLinks: [],
				jsonLdItems: [],
			},
			classification: {
				status: PAGE_CLASSIFICATION.AUTH_REQUIRED,
				reason: "Redirected to login or authwall page",
			},
		});

		const extractJobPosting = vi.fn();
		const generateCvAndEmail = vi.fn();
		const compileTexToPdf = vi.fn();
		const fakeLogger = createFakeLogger();

		const effect = applicationProcessExecute(APPLICATION_ID, {
			scraper: { scrapePage },
			extractJobPosting,
			generateCvAndEmail,
			compileTexToPdf,
			logger: fakeLogger,
		});
		await testRuntime.runPromise(effect);
		await testRuntime.dispose();

		expect(harness.state.application?.status).toBe(APPLICATION_STATUS.FAILED);
		expect(harness.state.application?.errorMessage).toContain(
			PAGE_CLASSIFICATION.AUTH_REQUIRED,
		);
		expect(harness.state.account.balance).toBe(
			3 + CREDIT_COST.APPLICATION_PROCESS,
		);
		expect(harness.state.transactions).toHaveLength(1);
		expect(harness.state.transactions[0]?.type).toBe(
			CREDIT_TRANSACTION_TYPE.CREDIT,
		);
		expect(harness.state.transactions[0]?.category).toBe(
			CREDIT_TRANSACTION_CATEGORY.REFUND,
		);
		expect(harness.state.transactions[0]?.referenceType).toBe(
			CREDIT_REFERENCE_TYPE.APPLICATION,
		);
		expect(harness.state.transactions[0]?.referenceId).toBe(APPLICATION_ID);
		expect(extractJobPosting).not.toHaveBeenCalled();
		expect(generateCvAndEmail).not.toHaveBeenCalled();
		expect(compileTexToPdf).not.toHaveBeenCalled();
		expect(harness.state.uploadedObjects.size).toBe(0);
	});

	it("processes a valid job page, compiles and uploads PDF, and marks completed", async (): Promise<void> => {
		const harness = createFakeTestHarness(APPLICATION_STATUS.QUEUED, 3);
		const testRuntime = ManagedRuntime.make(harness.layer);

		const scrapePage = vi.fn().mockResolvedValue({
			url: JOB_URL,
			finalUrl: JOB_URL,
			status: 200,
			html: "<html><body>Backend Engineer at Acme</body></html>",
			vendor: CHALLENGE_VENDOR.NONE,
			cookies: [],
			normalized: {
				pageTitle: "Senior Backend Engineer - Acme Corp",
				markdown:
					"# Senior Backend Engineer\nBuild distributed TypeScript APIs.",
				mailtoLinks: ["jobs@acme.test"],
				jsonLdItems: [
					{
						"@type": "JobPosting",
						title: "Senior Backend Engineer",
					},
				],
			},
			classification: {
				status: PAGE_CLASSIFICATION.SUCCESS,
				reason: "Page content verified",
			},
		});

		const extractedJob: TExtractedJob = {
			jobTitle: "Senior Backend Engineer",
			companyName: "Acme Corp",
			location: "Remote",
			salaryMin: 120000,
			salaryMax: 160000,
			salaryCurrency: "USD",
			jobSummary: "Build distributed TypeScript and PostgreSQL services.",
			applyType: APPLICATION_APPLY_TYPE.EMAIL,
			applyUrl: null,
			emailTo: "jobs@acme.test",
		};

		const sampleCv = createSampleCvContent();
		const generated: TGeneratedCvAndEmail = {
			cvContent: {
				...sampleCv,
				headline: "Senior Backend Engineer | TypeScript & Distributed Systems",
			},
			emailSubject: "Application for Senior Backend Engineer - Jane Doe",
			emailBody: "Hello Acme team, please find my tailored CV attached.",
		};

		const extractJobPosting = vi.fn().mockResolvedValue({
			job: extractedJob,
			usage: { promptTokens: 100, outputTokens: 50, totalTokens: 150 },
		});
		const generateCvAndEmail = vi.fn().mockResolvedValue({
			generated,
			usage: { promptTokens: 200, outputTokens: 100, totalTokens: 300 },
		});

		const fakePdfBytes = Buffer.from("%PDF-1.4\nfake-cv-pdf");
		const compileTexToPdf = vi.fn().mockResolvedValue(fakePdfBytes);
		const fakeLogger = createFakeLogger();

		const effect = applicationProcessJob(APPLICATION_ID, {
			scraper: { scrapePage },
			extractJobPosting,
			generateCvAndEmail,
			compileTexToPdf,
			logger: fakeLogger,
		});
		await testRuntime.runPromise(effect);
		await testRuntime.dispose();

		const expectedPdfPath = `applications/${USER_ID}/${APPLICATION_ID}/cv.pdf`;
		const uploadedPdf = harness.state.uploadedObjects.get(expectedPdfPath);
		const expectedBytes = new Uint8Array(fakePdfBytes);

		expect(harness.state.application?.status).toBe(APPLICATION_STATUS.READY);
		expect(harness.state.application?.jobTitle).toBe("Senior Backend Engineer");
		expect(harness.state.application?.companyName).toBe("Acme Corp");
		expect(harness.state.application?.emailTo).toBe("jobs@acme.test");
		expect(harness.state.application?.emailSubject).toBe(
			generated.emailSubject,
		);
		expect(harness.state.application?.emailBody).toBe(generated.emailBody);
		expect(harness.state.cv?.status).toBe(APPLICATION_CV_STATUS.READY);
		expect(harness.state.cv?.pdfFilePath).toBe(expectedPdfPath);
		expect(uploadedPdf?.contentType).toBe("application/pdf");
		expect(uploadedPdf?.bytes).toEqual(expectedBytes);
		expect(harness.state.account.balance).toBe(3);
		expect(harness.state.transactions).toHaveLength(0);
		expect(compileTexToPdf).toHaveBeenCalledTimes(1);
	});

	it("marks application and CV failed and refunds credits when PDF compilation fails", async (): Promise<void> => {
		const harness = createFakeTestHarness(APPLICATION_STATUS.QUEUED, 3);
		const testRuntime = ManagedRuntime.make(harness.layer);

		const scrapePage = vi.fn().mockResolvedValue({
			url: JOB_URL,
			finalUrl: JOB_URL,
			status: 200,
			html: "<html><body>Backend Engineer</body></html>",
			vendor: CHALLENGE_VENDOR.NONE,
			cookies: [],
			normalized: {
				pageTitle: "Backend Engineer",
				markdown: "# Backend Engineer\nDetails",
				mailtoLinks: [],
				jsonLdItems: [],
			},
			classification: {
				status: PAGE_CLASSIFICATION.SUCCESS,
				reason: "Page content verified",
			},
		});

		const extractedJob: TExtractedJob = {
			jobTitle: "Backend Engineer",
			companyName: "Acme Corp",
			location: "Remote",
			salaryMin: null,
			salaryMax: null,
			salaryCurrency: null,
			jobSummary: "TypeScript API development.",
			applyType: APPLICATION_APPLY_TYPE.FORM,
			applyUrl: JOB_URL,
			emailTo: "",
		};

		const generated: TGeneratedCvAndEmail = {
			cvContent: createSampleCvContent(),
			emailSubject: "Application for Backend Engineer",
			emailBody: "Please review my application.",
		};

		const extractJobPosting = vi.fn().mockResolvedValue({
			job: extractedJob,
			usage: { promptTokens: 50, outputTokens: 25, totalTokens: 75 },
		});
		const generateCvAndEmail = vi.fn().mockResolvedValue({
			generated,
			usage: { promptTokens: 50, outputTokens: 25, totalTokens: 75 },
		});

		const compileError = new Error("tectonic failed");
		const compileTexToPdf = vi.fn().mockRejectedValue(compileError);
		const fakeLogger = createFakeLogger();

		const effect = applicationProcessExecute(APPLICATION_ID, {
			scraper: { scrapePage },
			extractJobPosting,
			generateCvAndEmail,
			compileTexToPdf,
			logger: fakeLogger,
		});
		await testRuntime.runPromise(effect);
		await testRuntime.dispose();

		expect(harness.state.application?.status).toBe(APPLICATION_STATUS.FAILED);
		expect(harness.state.application?.errorMessage).toBe(
			"Processing failed due to a temporary service issue. Your credit has been refunded.",
		);
		expect(harness.state.cv?.status).toBe(APPLICATION_CV_STATUS.FAILED);
		expect(harness.state.cv?.errorMessage).toBe(
			"Processing failed due to a temporary service issue. Your credit has been refunded.",
		);
		expect(harness.state.account.balance).toBe(
			3 + CREDIT_COST.APPLICATION_PROCESS,
		);
		expect(harness.state.transactions).toHaveLength(1);
		expect(harness.state.transactions[0]?.category).toBe(
			CREDIT_TRANSACTION_CATEGORY.REFUND,
		);
	});

	it("skips processing without refunding when application cannot be claimed", async (): Promise<void> => {
		const harness = createFakeTestHarness(APPLICATION_STATUS.PROCESSING, 3);
		const testRuntime = ManagedRuntime.make(harness.layer);

		const scrapePage = vi.fn();
		const extractJobPosting = vi.fn();
		const generateCvAndEmail = vi.fn();
		const compileTexToPdf = vi.fn();
		const fakeLogger = createFakeLogger();

		const effect = applicationProcessJob(APPLICATION_ID, {
			scraper: { scrapePage },
			extractJobPosting,
			generateCvAndEmail,
			compileTexToPdf,
			logger: fakeLogger,
		});
		await testRuntime.runPromise(effect);
		await testRuntime.dispose();

		expect(harness.state.application?.status).toBe(
			APPLICATION_STATUS.PROCESSING,
		);
		expect(harness.state.account.balance).toBe(3);
		expect(harness.state.transactions).toHaveLength(0);
		expect(scrapePage).not.toHaveBeenCalled();
	});

	it("rethrows transient AiError on non-final attempt without marking failed or refunding", async (): Promise<void> => {
		const harness = createFakeTestHarness(APPLICATION_STATUS.QUEUED, 3);
		const testRuntime = ManagedRuntime.make(harness.layer);

		const scrapePage = vi.fn().mockResolvedValue({
			url: JOB_URL,
			finalUrl: JOB_URL,
			status: 200,
			html: "<html><body>Backend Engineer</body></html>",
			vendor: CHALLENGE_VENDOR.NONE,
			cookies: [],
			normalized: {
				pageTitle: "Backend Engineer",
				markdown: "# Backend Engineer\nDetails",
				mailtoLinks: [],
				jsonLdItems: [],
			},
			classification: {
				status: PAGE_CLASSIFICATION.SUCCESS,
				reason: "Page content verified",
			},
		});

		const transientError = new AiError(
			AI_ERROR_CODE.REQUEST_FAILED,
			"Gemini API returned HTTP 503",
			503,
		);
		const extractJobPosting = vi.fn().mockRejectedValue(transientError);
		const generateCvAndEmail = vi.fn();
		const compileTexToPdf = vi.fn();
		const fakeLogger = createFakeLogger();

		const effect = applicationProcessExecute(APPLICATION_ID, {
			scraper: { scrapePage },
			extractJobPosting,
			generateCvAndEmail,
			compileTexToPdf,
			logger: fakeLogger,
			attempt: 1,
			maxAttempts: 5,
		});
		const flipped = Effect.flip(effect);
		const thrown = await testRuntime.runPromise(flipped);
		await testRuntime.dispose();

		expect(thrown).toBe(transientError);
		expect(harness.state.application?.status).toBe(
			APPLICATION_STATUS.PROCESSING,
		);
		expect(harness.state.account.balance).toBe(3);
		expect(harness.state.transactions).toHaveLength(0);
	});

	it("processes an already-PROCESSING application on retry attempt and marks completed", async (): Promise<void> => {
		const harness = createFakeTestHarness(APPLICATION_STATUS.PROCESSING, 3);
		const testRuntime = ManagedRuntime.make(harness.layer);

		const scrapePage = vi.fn().mockResolvedValue({
			url: JOB_URL,
			finalUrl: JOB_URL,
			status: 200,
			html: "<html><body>Backend Engineer</body></html>",
			vendor: CHALLENGE_VENDOR.NONE,
			cookies: [],
			normalized: {
				pageTitle: "Backend Engineer",
				markdown: "# Backend Engineer\nDetails",
				mailtoLinks: [],
				jsonLdItems: [],
			},
			classification: {
				status: PAGE_CLASSIFICATION.SUCCESS,
				reason: "Page content verified",
			},
		});

		const extractedJob: TExtractedJob = {
			jobTitle: "Backend Engineer",
			companyName: "Acme Corp",
			location: "Remote",
			salaryMin: null,
			salaryMax: null,
			salaryCurrency: null,
			jobSummary: "TypeScript API development.",
			applyType: APPLICATION_APPLY_TYPE.FORM,
			applyUrl: JOB_URL,
			emailTo: "",
		};
		const generated: TGeneratedCvAndEmail = {
			cvContent: createSampleCvContent(),
			emailSubject: "Application for Backend Engineer",
			emailBody: "Please review my application.",
		};

		const extractJobPosting = vi.fn().mockResolvedValue({
			job: extractedJob,
			usage: { promptTokens: 50, outputTokens: 25, totalTokens: 75 },
		});
		const generateCvAndEmail = vi.fn().mockResolvedValue({
			generated,
			usage: { promptTokens: 50, outputTokens: 25, totalTokens: 75 },
		});
		const fakePdfBytes = Buffer.from("%PDF-1.4\nretry-cv-pdf");
		const compileTexToPdf = vi.fn().mockResolvedValue(fakePdfBytes);
		const fakeLogger = createFakeLogger();

		const effect = applicationProcessExecute(APPLICATION_ID, {
			scraper: { scrapePage },
			extractJobPosting,
			generateCvAndEmail,
			compileTexToPdf,
			logger: fakeLogger,
			attempt: 2,
			maxAttempts: 5,
		});
		await testRuntime.runPromise(effect);
		await testRuntime.dispose();

		expect(harness.state.application?.status).toBe(APPLICATION_STATUS.READY);
		expect(harness.state.account.balance).toBe(3);
		expect(harness.state.transactions).toHaveLength(0);
	});

	it("marks failed and refunds credits on final retry attempt for transient AiError", async (): Promise<void> => {
		const harness = createFakeTestHarness(APPLICATION_STATUS.PROCESSING, 3);
		const testRuntime = ManagedRuntime.make(harness.layer);

		const scrapePage = vi.fn().mockResolvedValue({
			url: JOB_URL,
			finalUrl: JOB_URL,
			status: 200,
			html: "<html><body>Backend Engineer</body></html>",
			vendor: CHALLENGE_VENDOR.NONE,
			cookies: [],
			normalized: {
				pageTitle: "Backend Engineer",
				markdown: "# Backend Engineer\nDetails",
				mailtoLinks: [],
				jsonLdItems: [],
			},
			classification: {
				status: PAGE_CLASSIFICATION.SUCCESS,
				reason: "Page content verified",
			},
		});

		const transientError = new AiError(
			AI_ERROR_CODE.RATE_LIMITED,
			"Gemini API rate limit exceeded",
			429,
		);
		const extractJobPosting = vi.fn().mockRejectedValue(transientError);
		const generateCvAndEmail = vi.fn();
		const compileTexToPdf = vi.fn();
		const fakeLogger = createFakeLogger();

		const effect = applicationProcessExecute(APPLICATION_ID, {
			scraper: { scrapePage },
			extractJobPosting,
			generateCvAndEmail,
			compileTexToPdf,
			logger: fakeLogger,
			attempt: 5,
			maxAttempts: 5,
		});
		await testRuntime.runPromise(effect);
		await testRuntime.dispose();

		expect(harness.state.application?.status).toBe(APPLICATION_STATUS.FAILED);
		expect(harness.state.account.balance).toBe(
			3 + CREDIT_COST.APPLICATION_PROCESS,
		);
		expect(harness.state.transactions).toHaveLength(1);
		expect(harness.state.transactions[0]?.category).toBe(
			CREDIT_TRANSACTION_CATEGORY.REFUND,
		);
	});
});
