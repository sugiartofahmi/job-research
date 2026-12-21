import type {
	TApplicationCvRecord,
	TApplicationNoteRecord,
	TApplicationRecord,
} from "#/application/domain/application.ts";
import type { applicationCvs } from "#/platform/db/tables/application-cvs.ts";
import type { applicationNotes } from "#/platform/db/tables/application-notes.ts";
import type { applications } from "#/platform/db/tables/applications.ts";
import { match, P } from "ts-pattern";

export const toApplicationCvRecord = (
	row: typeof applicationCvs.$inferSelect,
): TApplicationCvRecord => ({
	id: row.id,
	applicationId: row.applicationId,
	userId: row.userId,
	templateId: row.templateId,
	content: row.content,
	texFilePath: row.texFilePath,
	pdfFilePath: row.pdfFilePath,
	status: row.status,
	errorMessage: row.errorMessage,
	version: row.version,
	createdAt: row.createdAt,
	updatedAt: row.updatedAt,
});

export const toApplicationRecord = (
	applicationRow: typeof applications.$inferSelect,
	cvRow: typeof applicationCvs.$inferSelect | null,
): TApplicationRecord => {
	const mappedCv = match(cvRow)
		.with(P.nullish, (): TApplicationCvRecord | null => null)
		.otherwise((found): TApplicationCvRecord => toApplicationCvRecord(found));

	return {
		id: applicationRow.id,
		userId: applicationRow.userId,
		jobSearchId: applicationRow.jobSearchId,
		source: applicationRow.source,
		jobUrl: applicationRow.jobUrl,
		jobTitle: applicationRow.jobTitle,
		companyName: applicationRow.companyName,
		location: applicationRow.location,
		salaryMin: applicationRow.salaryMin,
		salaryMax: applicationRow.salaryMax,
		salaryCurrency: applicationRow.salaryCurrency,
		jobSummary: applicationRow.jobSummary,
		applyType: applicationRow.applyType,
		applyUrl: applicationRow.applyUrl,
		emailTo: applicationRow.emailTo,
		emailSubject: applicationRow.emailSubject,
		emailBody: applicationRow.emailBody,
		status: applicationRow.status,
		errorMessage: applicationRow.errorMessage,
		appliedAt: applicationRow.appliedAt,
		version: applicationRow.version,
		createdAt: applicationRow.createdAt,
		updatedAt: applicationRow.updatedAt,
		cv: mappedCv,
	};
};

export const toApplicationNoteRecord = (
	row: typeof applicationNotes.$inferSelect,
): TApplicationNoteRecord => ({
	id: row.id,
	applicationId: row.applicationId,
	userId: row.userId,
	category: row.category,
	title: row.title,
	content: row.content,
	version: row.version,
	createdAt: row.createdAt,
	updatedAt: row.updatedAt,
});
