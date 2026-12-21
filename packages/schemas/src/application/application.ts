export const ENTITY_VERSION_INITIAL = 1;

export const APPLICATION_SOURCE = {
	SEARCH: "search",
	MANUAL: "manual",
} as const;

export type TApplicationSource =
	(typeof APPLICATION_SOURCE)[keyof typeof APPLICATION_SOURCE];

export const APPLICATION_APPLY_TYPE = {
	EMAIL: "email",
	FORM: "form",
} as const;

export type TApplicationApplyType =
	(typeof APPLICATION_APPLY_TYPE)[keyof typeof APPLICATION_APPLY_TYPE];

export const APPLICATION_STATUS = {
	QUEUED: "queued",
	PROCESSING: "processing",
	READY: "ready",
	FAILED: "failed",
	APPLIED: "applied",
	SCREENING: "screening",
	INTERVIEW: "interview",
	OFFER: "offer",
	REJECTED: "rejected",
	GHOSTED: "ghosted",
} as const;

export type TApplicationStatus =
	(typeof APPLICATION_STATUS)[keyof typeof APPLICATION_STATUS];

export const APPLICATION_CV_STATUS = {
	PENDING: "pending",
	PROCESSING: "processing",
	READY: "ready",
	FAILED: "failed",
} as const;

export type TApplicationCvStatus =
	(typeof APPLICATION_CV_STATUS)[keyof typeof APPLICATION_CV_STATUS];

export const APPLICATION_NOTE_CATEGORY = {
	NOTE: "note",
	FEEDBACK: "feedback",
	STATUS_CHANGE: "status_change",
} as const;

export type TApplicationNoteCategory =
	(typeof APPLICATION_NOTE_CATEGORY)[keyof typeof APPLICATION_NOTE_CATEGORY];

import { z } from "zod";
import { cvContentSchema } from "../profile/profile.ts";
import { paginated, paginationSchema } from "../shared/pagination.ts";

export const applicationStatusSchema = z.enum([
	APPLICATION_STATUS.QUEUED,
	APPLICATION_STATUS.PROCESSING,
	APPLICATION_STATUS.READY,
	APPLICATION_STATUS.FAILED,
	APPLICATION_STATUS.APPLIED,
	APPLICATION_STATUS.SCREENING,
	APPLICATION_STATUS.INTERVIEW,
	APPLICATION_STATUS.OFFER,
	APPLICATION_STATUS.REJECTED,
	APPLICATION_STATUS.GHOSTED,
]);
export type TApplicationStatusEnum = z.infer<typeof applicationStatusSchema>;

export const applicationSourceSchema = z.enum([
	APPLICATION_SOURCE.SEARCH,
	APPLICATION_SOURCE.MANUAL,
]);
export type TApplicationSourceEnum = z.infer<typeof applicationSourceSchema>;

export const applicationApplyTypeSchema = z.enum([
	APPLICATION_APPLY_TYPE.EMAIL,
	APPLICATION_APPLY_TYPE.FORM,
]);
export type TApplicationApplyTypeEnum = z.infer<
	typeof applicationApplyTypeSchema
>;

export const applicationCvStatusSchema = z.enum([
	APPLICATION_CV_STATUS.PENDING,
	APPLICATION_CV_STATUS.PROCESSING,
	APPLICATION_CV_STATUS.READY,
	APPLICATION_CV_STATUS.FAILED,
]);
export type TApplicationCvStatusEnum = z.infer<
	typeof applicationCvStatusSchema
>;

export const applicationNoteCategorySchema = z.enum([
	APPLICATION_NOTE_CATEGORY.NOTE,
	APPLICATION_NOTE_CATEGORY.FEEDBACK,
	APPLICATION_NOTE_CATEGORY.STATUS_CHANGE,
]);
export type TApplicationNoteCategoryEnum = z.infer<
	typeof applicationNoteCategorySchema
>;

export const applicationIdInputSchema = z.object({
	id: z.uuid(),
});
export type TApplicationIdInput = z.infer<typeof applicationIdInputSchema>;

export const applicationCvSchema = z.object({
	id: z.uuid(),
	applicationId: z.uuid(),
	userId: z.string().min(1),
	templateId: z.uuid(),
	content: cvContentSchema,
	texFilePath: z.string().nullable(),
	pdfFilePath: z.string().nullable(),
	status: applicationCvStatusSchema,
	errorMessage: z.string().nullable(),
	version: z.number().int().min(1),
	createdAt: z.iso.datetime(),
	updatedAt: z.iso.datetime(),
});
export type TApplicationCv = z.infer<typeof applicationCvSchema>;

export const applicationSchema = z.object({
	id: z.uuid(),
	userId: z.string().min(1),
	jobSearchId: z.uuid().nullable(),
	source: applicationSourceSchema,
	jobUrl: z.url(),
	jobTitle: z.string(),
	companyName: z.string(),
	location: z.string(),
	salaryMin: z.number().int().nullable(),
	salaryMax: z.number().int().nullable(),
	salaryCurrency: z.string().nullable(),
	jobSummary: z.string(),
	applyType: applicationApplyTypeSchema,
	applyUrl: z.string().nullable(),
	emailTo: z.string(),
	emailSubject: z.string(),
	emailBody: z.string(),
	status: applicationStatusSchema,
	errorMessage: z.string().nullable(),
	appliedAt: z.iso.datetime().nullable(),
	version: z.number().int().min(1),
	createdAt: z.iso.datetime(),
	updatedAt: z.iso.datetime(),
	cv: applicationCvSchema.nullable(),
});
export type TApplication = z.infer<typeof applicationSchema>;

export const applicationSelectBatchInputSchema = z.object({
	jobSearchId: z.uuid(),
	jobUrls: z.array(z.url()).min(1).max(20),
	cvTemplateId: z.uuid().optional(),
});
export type TApplicationSelectBatchInput = z.infer<
	typeof applicationSelectBatchInputSchema
>;

export const applicationCreateManualInputSchema = z.object({
	jobUrl: z.url(),
	cvTemplateId: z.uuid().optional(),
});
export type TApplicationCreateManualInput = z.infer<
	typeof applicationCreateManualInputSchema
>;

export const applicationBatchCreateOutputSchema = z.object({
	applications: z.array(applicationSchema),
});
export type TApplicationBatchCreateOutput = z.infer<
	typeof applicationBatchCreateOutputSchema
>;

export const applicationListInputSchema = paginationSchema.extend({
	status: applicationStatusSchema.optional(),
});
export type TApplicationListInput = z.infer<typeof applicationListInputSchema>;

export const applicationListSchema = paginated(applicationSchema);
export type TApplicationList = z.infer<typeof applicationListSchema>;

export const applicationUpdateStatusInputSchema = z.object({
	id: z.uuid(),
	status: applicationStatusSchema,
	version: z.number().int().min(1).optional(),
});
export type TApplicationUpdateStatusInput = z.infer<
	typeof applicationUpdateStatusInputSchema
>;

export const applicationUpdateCvInputSchema = z.object({
	id: z.uuid(),
	content: cvContentSchema,
	templateId: z.uuid().optional(),
	version: z.number().int().min(1).optional(),
});
export type TApplicationUpdateCvInput = z.infer<
	typeof applicationUpdateCvInputSchema
>;

export const applicationRecompileCvInputSchema = z.object({
	id: z.uuid(),
	cvTemplateId: z.uuid().optional(),
});
export type TApplicationRecompileCvInput = z.infer<
	typeof applicationRecompileCvInputSchema
>;

export const applicationCvPdfOutputSchema = z.object({
	url: z.string().min(1),
	pdfFilePath: z.string().min(1),
});
export type TApplicationCvPdfOutput = z.infer<
	typeof applicationCvPdfOutputSchema
>;

export const applicationNoteSchema = z.object({
	id: z.uuid(),
	applicationId: z.uuid(),
	userId: z.string().min(1),
	category: applicationNoteCategorySchema,
	title: z.string(),
	content: z.string(),
	version: z.number().int().min(1),
	createdAt: z.iso.datetime(),
	updatedAt: z.iso.datetime(),
});
export type TApplicationNote = z.infer<typeof applicationNoteSchema>;

export const applicationNotesListInputSchema = z.object({
	applicationId: z.uuid(),
});
export type TApplicationNotesListInput = z.infer<
	typeof applicationNotesListInputSchema
>;

export const applicationNotesListSchema = z.array(applicationNoteSchema);
export type TApplicationNotesList = z.infer<typeof applicationNotesListSchema>;

export const applicationAddNoteInputSchema = z.object({
	applicationId: z.uuid(),
	category: applicationNoteCategorySchema.default(
		APPLICATION_NOTE_CATEGORY.NOTE,
	),
	title: z.string().trim().min(1).max(200),
	content: z.string().trim().min(1).max(4000),
});
export type TApplicationAddNoteInput = z.infer<
	typeof applicationAddNoteInputSchema
>;

export const applicationDeleteNoteInputSchema = z.object({
	applicationId: z.uuid(),
	noteId: z.uuid(),
});
export type TApplicationDeleteNoteInput = z.infer<
	typeof applicationDeleteNoteInputSchema
>;

export const applicationDeleteNoteOutputSchema = z.object({
	id: z.uuid(),
});
export type TApplicationDeleteNoteOutput = z.infer<
	typeof applicationDeleteNoteOutputSchema
>;
