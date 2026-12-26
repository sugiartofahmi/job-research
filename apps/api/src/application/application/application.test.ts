import {
	APPLICATION_APPLY_TYPE,
	APPLICATION_CV_STATUS,
	APPLICATION_NOTE_CATEGORY,
	APPLICATION_SOURCE,
	APPLICATION_STATUS,
	CREDIT_COST,
	CREDIT_INITIAL_BALANCE,
	CV_TEMPLATE_KEY,
	JOB_SEARCH_STATUS,
	type TCvContent,
} from "@app/schemas";
import type { ConfirmChannel } from "amqplib";
import { Effect, Layer } from "effect";
import { describe, expect, it, vi } from "vitest";

vi.mock("#/platform/observability/logger.ts", () => ({
	logger: {
		info: vi.fn(),
		warn: vi.fn(),
		error: vi.fn(),
		debug: vi.fn(),
	},
}));
import { applicationCreateManual } from "#/application/application/application-create-manual.ts";
import { applicationGet } from "#/application/application/application-get.ts";
import { applicationGetCvPdf } from "#/application/application/application-get-cv-pdf.ts";
import { applicationList } from "#/application/application/application-list.ts";
import { applicationNoteAdd } from "#/application/application/application-note-add.ts";
import { applicationNoteDelete } from "#/application/application/application-note-delete.ts";
import { applicationNotesList } from "#/application/application/application-notes-list.ts";
import { applicationRecompileCv } from "#/application/application/application-recompile-cv.ts";
import { applicationRemove } from "#/application/application/application-remove.ts";
import { applicationSelectBatch } from "#/application/application/application-select-batch.ts";
import { applicationUpdateCv } from "#/application/application/application-update-cv.ts";
import { applicationUpdateStatus } from "#/application/application/application-update-status.ts";
import {
	ApplicationRepo,
	type TApplicationCvRecord,
	type TApplicationNoteRecord,
	type TApplicationRecord,
	type TApplicationRepo,
	type TApplicationRepoId,
} from "#/application/domain/application.ts";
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
	JobSearchRepo,
	type TJobSearchRecord,
	type TJobSearchRepoId,
} from "#/job-search/index.ts";
import { QUEUE_NAME } from "#/platform/queue/queue-names.ts";
import {
	QueueService,
	type TQueueServiceId,
} from "#/platform/queue/rabbitmq.ts";
import {
	StorageService,
	type TStorageServiceId,
} from "#/platform/storage/storage-service.ts";
import {
	EBadRequest,
	EConflict,
	EInternal,
	ENotFound,
	EQueue,
} from "#/shared/errors.ts";

const USER_ID = "user-1";
const OTHER_USER_ID = "user-2";
const JOB_SEARCH_ID = "11111111-1111-4111-8111-111111111111";
const TEMPLATE_ID = "22222222-2222-4222-8222-222222222222";
const CREDIT_ID = "33333333-3333-4333-8333-333333333333";
const FIXED_DATE = new Date("2026-03-01T10:00:00.000Z");

const SAMPLE_CV_CONTENT: TCvContent = {
	fullName: "Jane Doe",
	headline: "Backend Engineer",
	email: "jane@example.com",
	phone: "+1234567890",
	location: "Remote",
	links: [],
	summary: "Builds distributed services.",
	skills: [],
	experiences: [],
	projects: [],
	education: [],
	awards: [],
	certifications: [],
};

const makeUuid = (counter: number): string => {
	const padded = String(counter).padStart(12, "0");
	return `00000000-0000-4000-8000-${padded}`;
};

type TPublishedMessage = {
	readonly queueName: string;
	readonly payload: unknown;
};

type TFakeEnv = {
	readonly layer: Layer.Layer<
		| TApplicationRepoId
		| TCreditRepoId
		| TCvTemplateRepoId
		| TJobSearchRepoId
		| TQueueServiceId
		| TStorageServiceId
	>;
	readonly applications: TApplicationRecord[];
	readonly notes: TApplicationNoteRecord[];
	readonly jobSearches: TJobSearchRecord[];
	readonly templates: TCvTemplateRow[];
	readonly creditState: {
		account: TCreditAccountRow | null;
		transactions: TCreditTransactionRow[];
	};
	readonly publishedMessages: TPublishedMessage[];
	readonly storedFiles: Map<string, Uint8Array<ArrayBuffer>>;
};

const createFakeEnv = (options?: {
	readonly initialBalance?: number;
	readonly initialApplications?: readonly TApplicationRecord[];
	readonly initialNotes?: readonly TApplicationNoteRecord[];
	readonly initialTemplates?: readonly TCvTemplateRow[];
	readonly queueShouldFail?: boolean;
	readonly storagePutShouldFail?: boolean;
	readonly storageGetUrlShouldFail?: boolean;
}): TFakeEnv => {
	let uuidCounter = 10;
	const applications: TApplicationRecord[] = (
		options?.initialApplications ?? []
	).map((item) => ({ ...item }));
	const notes: TApplicationNoteRecord[] = (options?.initialNotes ?? []).map(
		(item) => ({ ...item }),
	);
	const jobSearches: TJobSearchRecord[] = [
		{
			id: JOB_SEARCH_ID,
			userId: USER_ID,
			query: "backend engineer",
			location: "Remote",
			filters: {},
			results: [
				{
					position: 1,
					title: "Senior Backend Engineer",
					url: "https://example.com/jobs/1",
					domain: "example.com",
					snippet: "Great backend role",
				},
				{
					position: 2,
					title: "Staff Platform Engineer",
					url: "https://example.com/jobs/2",
					domain: "example.com",
					snippet: "Platform role",
				},
			],
			resultCount: 2,
			status: JOB_SEARCH_STATUS.COMPLETED,
			errorMessage: null,
			createdAt: FIXED_DATE,
			updatedAt: FIXED_DATE,
		},
	];
	const templates: TCvTemplateRow[] = (
		options?.initialTemplates ?? [
			{
				id: TEMPLATE_ID,
				key: CV_TEMPLATE_KEY.GENERAL_ATS,
				name: "General ATS",
				description: "ATS friendly",
				thumbnailFilePath: null,
				isActive: true,
				isDefault: true,
				version: 1,
				createdAt: FIXED_DATE,
				updatedAt: FIXED_DATE,
			},
		]
	).map((item) => ({ ...item }));

	const creditState: TFakeEnv["creditState"] = {
		account: {
			id: CREDIT_ID,
			userId: USER_ID,
			balance: options?.initialBalance ?? CREDIT_INITIAL_BALANCE,
			createdAt: FIXED_DATE,
			updatedAt: FIXED_DATE,
		},
		transactions: [],
	};
	const publishedMessages: TPublishedMessage[] = [];
	const storedFiles = new Map<string, Uint8Array<ArrayBuffer>>();

	const appRepo: TApplicationRepo = {
		create: (data) =>
			Effect.sync(() => {
				uuidCounter += 1;
				const created: TApplicationRecord = {
					id: makeUuid(uuidCounter),
					userId: data.userId,
					jobSearchId: data.jobSearchId,
					source: data.source,
					jobUrl: data.jobUrl,
					jobTitle: data.jobTitle,
					companyName: data.companyName,
					location: data.location,
					salaryMin: null,
					salaryMax: null,
					salaryCurrency: null,
					jobSummary: "",
					applyType: APPLICATION_APPLY_TYPE.FORM,
					applyUrl: null,
					emailTo: "",
					emailSubject: "",
					emailBody: "",
					status: data.status,
					errorMessage: null,
					appliedAt: null,
					version: 1,
					createdAt: FIXED_DATE,
					updatedAt: FIXED_DATE,
					cv: null,
				};
				applications.push(created);
				return { ...created };
			}),
		createMany: (items) =>
			Effect.sync(() => {
				const createdList: TApplicationRecord[] = [];
				for (const item of items) {
					uuidCounter += 1;
					const created: TApplicationRecord = {
						id: makeUuid(uuidCounter),
						userId: item.userId,
						jobSearchId: item.jobSearchId,
						source: item.source,
						jobUrl: item.jobUrl,
						jobTitle: item.jobTitle,
						companyName: item.companyName,
						location: item.location,
						salaryMin: null,
						salaryMax: null,
						salaryCurrency: null,
						jobSummary: "",
						applyType: APPLICATION_APPLY_TYPE.FORM,
						applyUrl: null,
						emailTo: "",
						emailSubject: "",
						emailBody: "",
						status: item.status,
						errorMessage: null,
						appliedAt: null,
						version: 1,
						createdAt: FIXED_DATE,
						updatedAt: FIXED_DATE,
						cv: null,
					};
					applications.push(created);
					createdList.push({ ...created });
				}
				return createdList;
			}),
		listByUser: (userId, pagination) =>
			Effect.sync(() => {
				const filtered = applications.filter((item) => item.userId === userId);
				const startIndex = (pagination.page - 1) * pagination.pageSize;
				const endIndex = startIndex + pagination.pageSize;
				const pageItems = filtered.slice(startIndex, endIndex);
				return { items: pageItems, total: filtered.length };
			}),
		listByUserAndStatus: (input) =>
			Effect.sync(() => {
				const filtered = applications.filter(
					(item) =>
						item.userId === input.userId && item.status === input.status,
				);
				const startIndex =
					(input.pagination.page - 1) * input.pagination.pageSize;
				const endIndex = startIndex + input.pagination.pageSize;
				const pageItems = filtered.slice(startIndex, endIndex);
				return { items: pageItems, total: filtered.length };
			}),
		findById: (id) =>
			Effect.sync(() => {
				const found = applications.find((item) => item.id === id);
				return found ? { ...found } : null;
			}),
		findByIdAndUserId: (id, userId) =>
			Effect.sync(() => {
				const found = applications.find(
					(item) => item.id === id && item.userId === userId,
				);
				return found ? { ...found } : null;
			}),
		updateStatus: (input) =>
			Effect.sync(() => {
				const targetIndex = applications.findIndex(
					(item) => item.id === input.id && item.userId === input.userId,
				);
				const isMissing = targetIndex === -1;
				if (isMissing) {
					return null;
				}
				const existing = applications[targetIndex];
				const isRowMissing = !existing;
				if (isRowMissing) {
					return null;
				}
				const updated: TApplicationRecord = {
					...existing,
					status: input.status,
					appliedAt: input.appliedAt,
					version: existing.version + 1,
					updatedAt: FIXED_DATE,
				};
				applications[targetIndex] = updated;
				return { ...updated };
			}),
		updateStatusWithVersion: (input) =>
			Effect.sync(() => {
				const targetIndex = applications.findIndex(
					(item) =>
						item.id === input.id &&
						item.userId === input.userId &&
						item.version === input.version,
				);
				const isMissing = targetIndex === -1;
				if (isMissing) {
					return null;
				}
				const existing = applications[targetIndex];
				const isRowMissing = !existing;
				if (isRowMissing) {
					return null;
				}
				const updated: TApplicationRecord = {
					...existing,
					status: input.status,
					appliedAt: input.appliedAt,
					version: existing.version + 1,
					updatedAt: FIXED_DATE,
				};
				applications[targetIndex] = updated;
				return { ...updated };
			}),
		upsertCv: (data) =>
			Effect.sync(() => {
				const targetIndex = applications.findIndex(
					(item) => item.id === data.applicationId,
				);
				const existingApp = applications[targetIndex];
				const existingCv = existingApp?.cv ?? null;
				uuidCounter += 1;
				const nextCv: TApplicationCvRecord = {
					id: existingCv?.id ?? makeUuid(uuidCounter),
					applicationId: data.applicationId,
					userId: data.userId,
					templateId: data.templateId,
					content: data.content,
					texFilePath: data.texFilePath,
					pdfFilePath: data.pdfFilePath,
					status: data.status,
					errorMessage: data.errorMessage,
					version: existingCv ? existingCv.version + 1 : 1,
					createdAt: existingCv?.createdAt ?? FIXED_DATE,
					updatedAt: FIXED_DATE,
				};
				const hasApp = !!existingApp;
				if (hasApp) {
					applications[targetIndex] = { ...existingApp, cv: nextCv };
				}
				return { ...nextCv };
			}),
		updateCvPaths: (input) =>
			Effect.sync(() => {
				const targetIndex = applications.findIndex(
					(item) => item.id === input.applicationId,
				);
				const existingApp = applications[targetIndex];
				const existingCv = existingApp?.cv;
				const isMissing = !existingApp || !existingCv;
				if (isMissing) {
					return null;
				}
				const updatedCv: TApplicationCvRecord = {
					...existingCv,
					templateId: input.templateId,
					texFilePath: input.texFilePath,
					pdfFilePath: input.pdfFilePath,
					status: input.status,
					errorMessage: null,
					version: existingCv.version + 1,
					updatedAt: FIXED_DATE,
				};
				applications[targetIndex] = { ...existingApp, cv: updatedCv };
				return { ...updatedCv };
			}),
		updateCvStatus: (input) =>
			Effect.sync(() => {
				const targetIndex = applications.findIndex(
					(item) => item.id === input.applicationId,
				);
				const existingApp = applications[targetIndex];
				const existingCv = existingApp?.cv;
				const isMissing = !existingApp || !existingCv;
				if (isMissing) {
					return null;
				}
				const updatedCv: TApplicationCvRecord = {
					...existingCv,
					status: input.status,
					errorMessage: input.errorMessage,
					version: existingCv.version + 1,
					updatedAt: FIXED_DATE,
				};
				applications[targetIndex] = { ...existingApp, cv: updatedCv };
				return { ...updatedCv };
			}),
		removeByIdAndUserId: (id, userId) =>
			Effect.sync(() => {
				const targetIndex = applications.findIndex(
					(item) => item.id === id && item.userId === userId,
				);
				const isMissing = targetIndex === -1;
				if (isMissing) {
					return false;
				}
				applications.splice(targetIndex, 1);
				return true;
			}),
		markProcessing: () => Effect.succeed(null),
		markCompleted: () => Effect.succeed(null),
		markFailed: () => Effect.succeed(null),
		findStaleProcessing: () => Effect.succeed([]),
		listNotesByApplicationId: (applicationId) =>
			Effect.sync(() =>
				notes.filter((note) => note.applicationId === applicationId),
			),
		addNote: (data) =>
			Effect.sync(() => {
				uuidCounter += 1;
				const created: TApplicationNoteRecord = {
					id: makeUuid(uuidCounter),
					applicationId: data.applicationId,
					userId: data.userId,
					category: data.category,
					title: data.title,
					content: data.content,
					version: 1,
					createdAt: FIXED_DATE,
					updatedAt: FIXED_DATE,
				};
				notes.push(created);
				return { ...created };
			}),
		deleteNoteById: (input) =>
			Effect.sync(() => {
				const targetIndex = notes.findIndex(
					(note) =>
						note.id === input.noteId &&
						note.applicationId === input.applicationId &&
						note.userId === input.userId,
				);
				const isMissing = targetIndex === -1;
				if (isMissing) {
					return false;
				}
				notes.splice(targetIndex, 1);
				return true;
			}),
	};

	const creditRepo: TCreditRepo = {
		findAccountByUserId: (userId) =>
			Effect.sync(() => {
				const account = creditState.account;
				const isMissing = !account;
				if (isMissing) {
					return null;
				}
				const isMatch = account.userId === userId;
				return isMatch ? { ...account } : null;
			}),
		createAccount: () =>
			Effect.fail(new EConflict({ message: "Already exists" })),
		applyBalanceDelta: (userId, delta) =>
			Effect.sync(() => {
				const account = creditState.account;
				const isMissing = !account;
				if (isMissing) {
					return null;
				}
				const isDifferentUser = account.userId !== userId;
				if (isDifferentUser) {
					return null;
				}
				const nextBalance = account.balance + delta;
				const isNegative = nextBalance < 0;
				if (isNegative) {
					return null;
				}
				const updated: TCreditAccountRow = {
					...account,
					balance: nextBalance,
					updatedAt: FIXED_DATE,
				};
				creditState.account = updated;
				return { ...updated };
			}),
		atomicDeductBalance: (userId, amount) =>
			creditRepo.applyBalanceDelta(userId, -amount),
		atomicAddBalance: (userId, amount) =>
			creditRepo.applyBalanceDelta(userId, amount),
		insertTransaction: (input) =>
			Effect.sync(() => {
				uuidCounter += 1;
				const created: TCreditTransactionRow = {
					id: makeUuid(uuidCounter),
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
				creditState.transactions.push(created);
				return created;
			}),
		listTransactionsByUserId: () => Effect.succeed({ items: [], total: 0 }),
	};

	const cvTemplateRepo: TCvTemplateRepo = {
		listActive: () =>
			Effect.sync(() => templates.filter((item) => item.isActive)),
		listAll: () => Effect.sync(() => [...templates]),
		findById: (id) =>
			Effect.sync(() => {
				const found = templates.find((item) => item.id === id);
				return found ? { ...found } : null;
			}),
		findByKey: (key) =>
			Effect.sync(() => {
				const found = templates.find((item) => item.key === key);
				return found ? { ...found } : null;
			}),
		create: () => Effect.fail(new EConflict({ message: "Not implemented" })),
		updateById: () => Effect.succeed(null),
		deleteById: () => Effect.succeed(false),
	};

	const jobSearchRepo = JobSearchRepo.of({
		insert: () => Effect.sync(() => jobSearches[0] as TJobSearchRecord),
		findById: (id) =>
			Effect.sync(() => {
				const found = jobSearches.find((item) => item.id === id);
				return found ? { ...found } : null;
			}),
		findByIdForUser: (id, userId) =>
			Effect.sync(() => {
				const found = jobSearches.find(
					(item) => item.id === id && item.userId === userId,
				);
				return found ? { ...found } : null;
			}),
		listByUser: () => Effect.succeed({ items: [], total: 0 }),
		markProcessing: () => Effect.succeed(null),
		markCompleted: () => Effect.succeed(null),
		markFailed: () => Effect.succeed(null),
		findByStatusAndUpdatedBefore: () => Effect.succeed([]),
	});

	const fakeChannel = {
		assertQueue: vi
			.fn()
			.mockResolvedValue({ queue: "", messageCount: 0, consumerCount: 0 }),
		sendToQueue: vi.fn(
			(
				queueName: string,
				content: Buffer,
				_options: Record<string, unknown>,
				callback: (error: unknown) => void,
			) => {
				const shouldFail = options?.queueShouldFail === true;
				if (shouldFail) {
					callback(new Error("Broker unavailable"));
					return false;
				}
				const decoded = content.toString("utf8");
				const parsedPayload: unknown = JSON.parse(decoded);
				publishedMessages.push({ queueName, payload: parsedPayload });
				callback(null);
				return true;
			},
		),
	} as unknown as ConfirmChannel;

	const queueService = QueueService.of({
		connection: () =>
			Effect.fail(new EQueue({ cause: new Error("Not implemented") })),
		channel: () => Effect.succeed(fakeChannel),
		close: async () => undefined,
	});

	const storageService = StorageService.of({
		storage: {
			put: async (key, body) => {
				const shouldFail = options?.storagePutShouldFail === true;
				if (shouldFail) {
					throw new Error("S3 upload failed");
				}
				const isStringBody = typeof body === "string";
				if (isStringBody) {
					const bodyBuffer = Buffer.from(body);
					const bytes = new Uint8Array(bodyBuffer);
					storedFiles.set(key, bytes);
					return;
				}
				storedFiles.set(key, body);
			},
			get: async (key) => storedFiles.get(key) ?? null,
			remove: async (key) => {
				storedFiles.delete(key);
			},
			getUrl: async (key) => {
				const shouldFail = options?.storageGetUrlShouldFail === true;
				if (shouldFail) {
					throw new Error("S3 presign failed");
				}
				return `https://storage.test/${key}`;
			},
		},
	});

	const layer = Layer.mergeAll(
		Layer.succeed(ApplicationRepo, appRepo),
		Layer.succeed(CreditRepo, creditRepo),
		Layer.succeed(CvTemplateRepo, cvTemplateRepo),
		Layer.succeed(JobSearchRepo, jobSearchRepo),
		Layer.succeed(QueueService, queueService),
		Layer.succeed(StorageService, storageService),
	);

	return {
		layer,
		applications,
		notes,
		jobSearches,
		templates,
		creditState,
		publishedMessages,
		storedFiles,
	};
};

const makeSampleRecord = (
	overrides?: Partial<TApplicationRecord>,
): TApplicationRecord => ({
	id: makeUuid(1),
	userId: USER_ID,
	jobSearchId: JOB_SEARCH_ID,
	source: APPLICATION_SOURCE.SEARCH,
	jobUrl: "https://example.com/jobs/existing",
	jobTitle: "Existing Role",
	companyName: "Acme",
	location: "Remote",
	salaryMin: 100000,
	salaryMax: 150000,
	salaryCurrency: "USD",
	jobSummary: "Existing summary",
	applyType: APPLICATION_APPLY_TYPE.FORM,
	applyUrl: "https://example.com/apply",
	emailTo: "",
	emailSubject: "",
	emailBody: "",
	status: APPLICATION_STATUS.READY,
	errorMessage: null,
	appliedAt: null,
	version: 1,
	createdAt: FIXED_DATE,
	updatedAt: FIXED_DATE,
	cv: {
		id: makeUuid(2),
		applicationId: makeUuid(1),
		userId: USER_ID,
		templateId: TEMPLATE_ID,
		content: SAMPLE_CV_CONTENT,
		texFilePath: null,
		pdfFilePath: "applications/user-1/app-1/cv-1.pdf",
		status: APPLICATION_CV_STATUS.READY,
		errorMessage: null,
		version: 1,
		createdAt: FIXED_DATE,
		updatedAt: FIXED_DATE,
	},
	...overrides,
});

describe("application use-cases", () => {
	it("selectBatch dedupes existing URLs, deducts credits, creates applications, and publishes queue messages", async () => {
		const existingApp = makeSampleRecord({
			jobUrl: "https://example.com/jobs/1",
		});
		const fake = createFakeEnv({
			initialBalance: 10,
			initialApplications: [existingApp],
		});

		const effect = applicationSelectBatch(USER_ID, {
			jobSearchId: JOB_SEARCH_ID,
			jobUrls: [
				"https://example.com/jobs/1",
				"https://example.com/jobs/2",
				"https://example.com/jobs/2",
			],
		}).pipe(Effect.provide(fake.layer));

		const result = await Effect.runPromise(effect);
		expect(result.applications).toHaveLength(1);
		expect(result.applications[0]?.jobUrl).toBe("https://example.com/jobs/2");
		expect(result.applications[0]?.jobTitle).toBe("Staff Platform Engineer");
		expect(fake.creditState.account?.balance).toBe(
			10 - CREDIT_COST.APPLICATION_PROCESS,
		);
		expect(fake.publishedMessages).toHaveLength(1);
		expect(fake.publishedMessages[0]?.queueName).toBe(
			QUEUE_NAME.APPLICATION_PROCESS,
		);
		expect(fake.publishedMessages[0]?.payload).toEqual({
			applicationId: result.applications[0]?.id,
		});
	});

	it("selectBatch returns empty list without deducting credits when all URLs already exist", async () => {
		const existingApp = makeSampleRecord({
			jobUrl: "https://example.com/jobs/1",
		});
		const fake = createFakeEnv({
			initialBalance: 10,
			initialApplications: [existingApp],
		});

		const effect = applicationSelectBatch(USER_ID, {
			jobSearchId: JOB_SEARCH_ID,
			jobUrls: ["https://example.com/jobs/1"],
		}).pipe(Effect.provide(fake.layer));

		const result = await Effect.runPromise(effect);
		expect(result.applications).toEqual([]);
		expect(fake.creditState.account?.balance).toBe(10);
		expect(fake.publishedMessages).toHaveLength(0);
	});

	it("selectBatch fails with ENotFound for missing job search and EBadRequest for insufficient credits", async () => {
		const fake = createFakeEnv({ initialBalance: 1 });

		const missingSearchEffect = applicationSelectBatch(OTHER_USER_ID, {
			jobSearchId: JOB_SEARCH_ID,
			jobUrls: ["https://example.com/jobs/2"],
		}).pipe(Effect.provide(fake.layer), Effect.flip);
		const missingError = await Effect.runPromise(missingSearchEffect);
		expect(missingError).toBeInstanceOf(ENotFound);

		const insufficientEffect = applicationSelectBatch(USER_ID, {
			jobSearchId: JOB_SEARCH_ID,
			jobUrls: ["https://example.com/jobs/2"],
		}).pipe(Effect.provide(fake.layer), Effect.flip);
		const insufficientError = await Effect.runPromise(insufficientEffect);
		expect(insufficientError).toBeInstanceOf(EBadRequest);
		expect(fake.applications).toHaveLength(0);
	});

	it("createManual deducts credits, creates application, publishes to queue, and refunds on queue failure", async () => {
		const okFake = createFakeEnv({ initialBalance: 10 });
		const okEffect = applicationCreateManual(USER_ID, {
			jobUrl: "https://example.com/manual-job",
		}).pipe(Effect.provide(okFake.layer));

		const created = await Effect.runPromise(okEffect);
		expect(created.source).toBe(APPLICATION_SOURCE.MANUAL);
		expect(created.jobUrl).toBe("https://example.com/manual-job");
		expect(okFake.creditState.account?.balance).toBe(
			10 - CREDIT_COST.APPLICATION_PROCESS,
		);
		expect(okFake.publishedMessages).toHaveLength(1);

		const failingFake = createFakeEnv({
			initialBalance: 10,
			queueShouldFail: true,
		});
		const failEffect = applicationCreateManual(USER_ID, {
			jobUrl: "https://example.com/manual-job",
		}).pipe(Effect.provide(failingFake.layer), Effect.flip);

		const queueError = await Effect.runPromise(failEffect);
		expect(queueError).toBeInstanceOf(EQueue);
		expect(failingFake.creditState.account?.balance).toBe(10);
	});

	it("list filters by status when provided and get returns single application or fails when missing", async () => {
		const appOne = makeSampleRecord({
			id: makeUuid(1),
			status: APPLICATION_STATUS.READY,
		});
		const appTwo = makeSampleRecord({
			id: makeUuid(2),
			status: APPLICATION_STATUS.APPLIED,
			appliedAt: FIXED_DATE,
			cv: null,
		});
		const fake = createFakeEnv({ initialApplications: [appOne, appTwo] });

		const allEffect = applicationList(USER_ID, { page: 1, pageSize: 10 }).pipe(
			Effect.provide(fake.layer),
		);
		const allResult = await Effect.runPromise(allEffect);
		expect(allResult.total).toBe(2);

		const filteredEffect = applicationList(USER_ID, {
			page: 1,
			pageSize: 10,
			status: APPLICATION_STATUS.APPLIED,
		}).pipe(Effect.provide(fake.layer));
		const filteredResult = await Effect.runPromise(filteredEffect);
		expect(filteredResult.total).toBe(1);
		expect(filteredResult.items[0]?.id).toBe(makeUuid(2));
		const expectedAppliedAtIso = FIXED_DATE.toISOString();
		expect(filteredResult.items[0]?.appliedAt).toBe(expectedAppliedAtIso);

		const getEffect = applicationGet(USER_ID, { id: makeUuid(1) }).pipe(
			Effect.provide(fake.layer),
		);
		const fetched = await Effect.runPromise(getEffect);
		expect(fetched.id).toBe(makeUuid(1));
		expect(fetched.cv?.templateId).toBe(TEMPLATE_ID);

		const missingGetEffect = applicationGet(OTHER_USER_ID, {
			id: makeUuid(1),
		}).pipe(Effect.provide(fake.layer), Effect.flip);
		const missingError = await Effect.runPromise(missingGetEffect);
		expect(missingError).toBeInstanceOf(ENotFound);
	});

	it("updateStatus sets appliedAt when APPLIED and checks optimistic version", async () => {
		const app = makeSampleRecord({ id: makeUuid(1), appliedAt: null });
		const fake = createFakeEnv({ initialApplications: [app] });

		const appliedEffect = applicationUpdateStatus(USER_ID, {
			id: makeUuid(1),
			status: APPLICATION_STATUS.APPLIED,
			version: 1,
		}).pipe(Effect.provide(fake.layer));
		const updated = await Effect.runPromise(appliedEffect);
		expect(updated.status).toBe(APPLICATION_STATUS.APPLIED);
		expect(updated.appliedAt).not.toBeNull();
		expect(updated.version).toBe(2);

		const conflictEffect = applicationUpdateStatus(USER_ID, {
			id: makeUuid(1),
			status: APPLICATION_STATUS.INTERVIEW,
			version: 1,
		}).pipe(Effect.provide(fake.layer), Effect.flip);
		const conflictError = await Effect.runPromise(conflictEffect);
		expect(conflictError).toBeInstanceOf(EConflict);
	});

	it("updateCv upserts CV content and checks version conflict", async () => {
		const app = makeSampleRecord({ id: makeUuid(1), cv: null });
		const fake = createFakeEnv({ initialApplications: [app] });

		const upsertEffect = applicationUpdateCv(USER_ID, {
			id: makeUuid(1),
			content: SAMPLE_CV_CONTENT,
		}).pipe(Effect.provide(fake.layer));
		const updated = await Effect.runPromise(upsertEffect);
		expect(updated.cv?.content.fullName).toBe("Jane Doe");
		expect(updated.cv?.templateId).toBe(TEMPLATE_ID);
		expect(updated.cv?.version).toBe(1);

		const conflictEffect = applicationUpdateCv(USER_ID, {
			id: makeUuid(1),
			content: SAMPLE_CV_CONTENT,
			version: 99,
		}).pipe(Effect.provide(fake.layer), Effect.flip);
		const conflictError = await Effect.runPromise(conflictEffect);
		expect(conflictError).toBeInstanceOf(EConflict);
	});

	it("recompileCv renders PDF, uploads to storage, updates paths, and handles failures", async () => {
		const app = makeSampleRecord({ id: makeUuid(1) });
		const fake = createFakeEnv({ initialApplications: [app] });
		const fakePdf = Buffer.from("%PDF-1.4\nfake");

		const recompileEffect = applicationRecompileCv({
			userId: USER_ID,
			input: { id: makeUuid(1) },
			deps: {
				compilePdf: async () => fakePdf,
			},
		}).pipe(Effect.provide(fake.layer));
		const recompiled = await Effect.runPromise(recompileEffect);
		expect(recompiled.cv?.status).toBe(APPLICATION_CV_STATUS.READY);
		expect(recompiled.cv?.pdfFilePath).toContain("applications/");
		expect(fake.storedFiles.size).toBe(1);

		const noCvApp = makeSampleRecord({ id: makeUuid(9), cv: null });
		const noCvFake = createFakeEnv({ initialApplications: [noCvApp] });
		const missingCvEffect = applicationRecompileCv({
			userId: USER_ID,
			input: { id: makeUuid(9) },
		}).pipe(Effect.provide(noCvFake.layer), Effect.flip);
		const missingCvError = await Effect.runPromise(missingCvEffect);
		expect(missingCvError).toBeInstanceOf(EBadRequest);

		const compileFailFake = createFakeEnv({
			initialApplications: [makeSampleRecord({ id: makeUuid(1) })],
		});
		const compileFailEffect = applicationRecompileCv({
			userId: USER_ID,
			input: { id: makeUuid(1) },
			deps: {
				compilePdf: async () => {
					throw new Error("pdflatex exited with status 1");
				},
			},
		}).pipe(Effect.provide(compileFailFake.layer), Effect.flip);
		const compileFailError = await Effect.runPromise(compileFailEffect);
		expect(compileFailError).toBeInstanceOf(EInternal);
		expect(compileFailFake.applications[0]?.cv?.status).toBe(
			APPLICATION_CV_STATUS.FAILED,
		);

		const uploadFailFake = createFakeEnv({
			initialApplications: [makeSampleRecord({ id: makeUuid(1) })],
			storagePutShouldFail: true,
		});
		const uploadFailEffect = applicationRecompileCv({
			userId: USER_ID,
			input: { id: makeUuid(1) },
			deps: { compilePdf: async () => fakePdf },
		}).pipe(Effect.provide(uploadFailFake.layer), Effect.flip);
		const uploadFailError = await Effect.runPromise(uploadFailEffect);
		expect(uploadFailError).toBeInstanceOf(EInternal);
		expect(uploadFailFake.applications[0]?.cv?.status).toBe(
			APPLICATION_CV_STATUS.FAILED,
		);
	});

	it("getCvPdf returns signed URL and pdfFilePath or fails when missing", async () => {
		const app = makeSampleRecord({ id: makeUuid(1) });
		const fake = createFakeEnv({ initialApplications: [app] });

		const pdfEffect = applicationGetCvPdf(USER_ID, { id: makeUuid(1) }).pipe(
			Effect.provide(fake.layer),
		);
		const pdfResult = await Effect.runPromise(pdfEffect);
		expect(pdfResult).toEqual({
			url: "https://storage.test/applications/user-1/app-1/cv-1.pdf",
			pdfFilePath: "applications/user-1/app-1/cv-1.pdf",
		});

		const noCvApp = makeSampleRecord({ id: makeUuid(2), cv: null });
		const noPdfFake = createFakeEnv({ initialApplications: [noCvApp] });
		const missingPdfEffect = applicationGetCvPdf(USER_ID, {
			id: makeUuid(2),
		}).pipe(Effect.provide(noPdfFake.layer), Effect.flip);
		const missingPdfError = await Effect.runPromise(missingPdfEffect);
		expect(missingPdfError).toBeInstanceOf(ENotFound);

		const urlFailFake = createFakeEnv({
			initialApplications: [makeSampleRecord({ id: makeUuid(1) })],
			storageGetUrlShouldFail: true,
		});
		const urlFailEffect = applicationGetCvPdf(USER_ID, {
			id: makeUuid(1),
		}).pipe(Effect.provide(urlFailFake.layer), Effect.flip);
		const urlFailError = await Effect.runPromise(urlFailEffect);
		expect(urlFailError).toBeInstanceOf(EInternal);
	});

	it("remove deletes application and notes CRUD lists, adds, and deletes notes", async () => {
		const app = makeSampleRecord({ id: makeUuid(1) });
		const fake = createFakeEnv({ initialApplications: [app] });

		const addNoteEffect = applicationNoteAdd(USER_ID, {
			applicationId: makeUuid(1),
			category: APPLICATION_NOTE_CATEGORY.NOTE,
			title: "Recruiter call",
			content: "Spoke with recruiter about system design.",
		}).pipe(Effect.provide(fake.layer));
		const addedNote = await Effect.runPromise(addNoteEffect);
		expect(addedNote.title).toBe("Recruiter call");
		expect(addedNote.version).toBe(1);

		const listNotesEffect = applicationNotesList(USER_ID, {
			applicationId: makeUuid(1),
		}).pipe(Effect.provide(fake.layer));
		const listedNotes = await Effect.runPromise(listNotesEffect);
		expect(listedNotes).toHaveLength(1);

		const deleteNoteEffect = applicationNoteDelete(USER_ID, {
			applicationId: makeUuid(1),
			noteId: addedNote.id,
		}).pipe(Effect.provide(fake.layer));
		const deletedNote = await Effect.runPromise(deleteNoteEffect);
		expect(deletedNote).toEqual({ id: addedNote.id });

		const missingNoteEffect = applicationNoteDelete(USER_ID, {
			applicationId: makeUuid(1),
			noteId: addedNote.id,
		}).pipe(Effect.provide(fake.layer), Effect.flip);
		const missingNoteError = await Effect.runPromise(missingNoteEffect);
		expect(missingNoteError).toBeInstanceOf(ENotFound);

		const removeEffect = applicationRemove(USER_ID, { id: makeUuid(1) }).pipe(
			Effect.provide(fake.layer),
		);
		const removed = await Effect.runPromise(removeEffect);
		expect(removed).toEqual({ id: makeUuid(1) });
		expect(fake.applications).toHaveLength(0);
	});
});
