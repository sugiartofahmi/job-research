import type {
	TApplicationApplyType,
	TApplicationCvStatus,
	TApplicationNoteCategory,
	TApplicationSource,
	TApplicationStatus,
	TCvContent,
	TPagination,
} from "@app/schemas";
import { Context, type Effect } from "effect";
import type { TBaseRow } from "#/shared/base-row.ts";
import type { EDatabase } from "#/shared/errors.ts";
import type { TRowPage } from "#/shared/pagination.ts";
import { REPO_TAG } from "#/shared/repo-tags.ts";
import type { TServiceId } from "#/shared/service-id.ts";

export type TApplicationCvRecord = TBaseRow & {
	readonly applicationId: string;
	readonly userId: string;
	readonly templateId: string;
	readonly content: TCvContent;
	readonly texFilePath: string | null;
	readonly pdfFilePath: string | null;
	readonly status: TApplicationCvStatus;
	readonly errorMessage: string | null;
	readonly version: number;
};

export type TApplicationRecord = TBaseRow & {
	readonly userId: string;
	readonly jobSearchId: string | null;
	readonly source: TApplicationSource;
	readonly jobUrl: string;
	readonly jobTitle: string;
	readonly companyName: string;
	readonly location: string;
	readonly salaryMin: number | null;
	readonly salaryMax: number | null;
	readonly salaryCurrency: string | null;
	readonly jobSummary: string;
	readonly applyType: TApplicationApplyType;
	readonly applyUrl: string | null;
	readonly emailTo: string;
	readonly emailSubject: string;
	readonly emailBody: string;
	readonly status: TApplicationStatus;
	readonly errorMessage: string | null;
	readonly appliedAt: Date | null;
	readonly version: number;
	readonly cv: TApplicationCvRecord | null;
};

export type TApplicationNoteRecord = TBaseRow & {
	readonly applicationId: string;
	readonly userId: string;
	readonly category: TApplicationNoteCategory;
	readonly title: string;
	readonly content: string;
	readonly version: number;
};

export type TApplicationCreateData = {
	readonly userId: string;
	readonly jobSearchId: string | null;
	readonly source: TApplicationSource;
	readonly jobUrl: string;
	readonly jobTitle: string;
	readonly companyName: string;
	readonly location: string;
	readonly status: TApplicationStatus;
};

export type TApplicationCompleteData = {
	readonly jobTitle: string;
	readonly companyName: string;
	readonly location: string;
	readonly salaryMin: number | null;
	readonly salaryMax: number | null;
	readonly salaryCurrency: string | null;
	readonly jobSummary: string;
	readonly applyType: TApplicationApplyType;
	readonly applyUrl: string | null;
	readonly emailTo: string;
	readonly emailSubject: string;
	readonly emailBody: string;
};

export type TApplicationCvUpsertData = {
	readonly applicationId: string;
	readonly userId: string;
	readonly templateId: string;
	readonly content: TCvContent;
	readonly texFilePath: string | null;
	readonly pdfFilePath: string | null;
	readonly status: TApplicationCvStatus;
	readonly errorMessage: string | null;
};

export type TApplicationNoteCreateData = {
	readonly applicationId: string;
	readonly userId: string;
	readonly category: TApplicationNoteCategory;
	readonly title: string;
	readonly content: string;
};

export type TApplicationListByStatusInput = {
	readonly userId: string;
	readonly status: TApplicationStatus;
	readonly pagination: TPagination;
};

export type TApplicationUpdateStatusInput = {
	readonly id: string;
	readonly userId: string;
	readonly status: TApplicationStatus;
	readonly appliedAt: Date | null;
};

export type TApplicationUpdateStatusWithVersionInput = {
	readonly id: string;
	readonly userId: string;
	readonly status: TApplicationStatus;
	readonly version: number;
	readonly appliedAt: Date | null;
};

export type TApplicationUpdateCvPathsInput = {
	readonly applicationId: string;
	readonly templateId: string;
	readonly texFilePath: string | null;
	readonly pdfFilePath: string;
	readonly status: TApplicationCvStatus;
};

export type TApplicationUpdateCvStatusInput = {
	readonly applicationId: string;
	readonly status: TApplicationCvStatus;
	readonly errorMessage: string | null;
};

export type TApplicationDeleteNoteInput = {
	readonly noteId: string;
	readonly applicationId: string;
	readonly userId: string;
};

export type TApplicationRepo = {
	readonly create: (
		data: TApplicationCreateData,
	) => Effect.Effect<TApplicationRecord, EDatabase>;
	readonly createMany: (
		items: readonly TApplicationCreateData[],
	) => Effect.Effect<readonly TApplicationRecord[], EDatabase>;
	readonly listByUser: (
		userId: string,
		pagination: TPagination,
	) => Effect.Effect<TRowPage<TApplicationRecord>, EDatabase>;
	readonly listByUserAndStatus: (
		input: TApplicationListByStatusInput,
	) => Effect.Effect<TRowPage<TApplicationRecord>, EDatabase>;
	readonly findById: (
		id: string,
	) => Effect.Effect<TApplicationRecord | null, EDatabase>;
	readonly findByIdAndUserId: (
		id: string,
		userId: string,
	) => Effect.Effect<TApplicationRecord | null, EDatabase>;
	readonly updateStatus: (
		input: TApplicationUpdateStatusInput,
	) => Effect.Effect<TApplicationRecord | null, EDatabase>;
	readonly updateStatusWithVersion: (
		input: TApplicationUpdateStatusWithVersionInput,
	) => Effect.Effect<TApplicationRecord | null, EDatabase>;
	readonly upsertCv: (
		data: TApplicationCvUpsertData,
	) => Effect.Effect<TApplicationCvRecord, EDatabase>;
	readonly updateCvPaths: (
		input: TApplicationUpdateCvPathsInput,
	) => Effect.Effect<TApplicationCvRecord | null, EDatabase>;
	readonly updateCvStatus: (
		input: TApplicationUpdateCvStatusInput,
	) => Effect.Effect<TApplicationCvRecord | null, EDatabase>;
	readonly removeByIdAndUserId: (
		id: string,
		userId: string,
	) => Effect.Effect<boolean, EDatabase>;
	readonly markProcessing: (
		id: string,
	) => Effect.Effect<TApplicationRecord | null, EDatabase>;
	readonly markCompleted: (
		id: string,
		data: TApplicationCompleteData,
	) => Effect.Effect<TApplicationRecord | null, EDatabase>;
	readonly markFailed: (
		id: string,
		errorMessage: string,
	) => Effect.Effect<TApplicationRecord | null, EDatabase>;
	readonly findStaleProcessing: (
		cutoff: Date,
	) => Effect.Effect<readonly TApplicationRecord[], EDatabase>;
	readonly listNotesByApplicationId: (
		applicationId: string,
	) => Effect.Effect<readonly TApplicationNoteRecord[], EDatabase>;
	readonly addNote: (
		data: TApplicationNoteCreateData,
	) => Effect.Effect<TApplicationNoteRecord, EDatabase>;
	readonly deleteNoteById: (
		input: TApplicationDeleteNoteInput,
	) => Effect.Effect<boolean, EDatabase>;
};

export type TApplicationRepoId = TServiceId<typeof REPO_TAG.APPLICATION>;

export const ApplicationRepo = Context.Service<
	TApplicationRepoId,
	TApplicationRepo
>(REPO_TAG.APPLICATION);

export const APPLICATION_ERROR_MESSAGE = {
	NOT_FOUND: "Application not found",
	JOB_SEARCH_NOT_FOUND: "Job search not found",
	TEMPLATE_NOT_FOUND: "CV template not found",
	TEMPLATE_NONE_ACTIVE: "No active CV template available",
	VERSION_CONFLICT: "Application was modified by another request",
	CV_CONTENT_MISSING: "Application does not have tailored CV content",
	CV_PDF_NOT_FOUND: "Application CV PDF not found",
	NOTE_NOT_FOUND: "Application note not found",
	CREDIT_ACCOUNT_NOT_FOUND: "Credit account not found",
	INSUFFICIENT_CREDITS: "Insufficient credits",
} as const;

export const APPLICATION_LOG_EVENT = {
	QUEUE_PUBLISH_FAILED: "application.queue.publish_failed",
	CREDIT_REFUND_FAILED: "application.credit.refund_failed",
	CV_RENDER_FAILED: "application.cv.render_failed",
	CV_COMPILE_FAILED: "application.cv.compile_failed",
	CV_UPLOAD_FAILED: "application.cv.upload_failed",
	CV_PDF_URL_FAILED: "application.cv.pdf_url_failed",
} as const;

export const APPLICATION_STORAGE_SEGMENT = {
	ROOT: "applications",
	CV_PREFIX: "cv",
	PDF_EXTENSION: ".pdf",
} as const;

export const APPLICATION_MIME_TYPE = {
	PDF: "application/pdf",
} as const;
