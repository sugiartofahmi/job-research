import {
	applicationCvSchema,
	applicationNoteSchema,
	applicationSchema,
	type TApplication,
	type TApplicationCv,
	type TApplicationNote,
} from "@app/schemas";
import type {
	TApplicationCvRecord,
	TApplicationNoteRecord,
	TApplicationRecord,
} from "#/application/domain/application.ts";

export const toApplicationCvDto = (
	record: TApplicationCvRecord,
): TApplicationCv => {
	const createdAtIso = record.createdAt.toISOString();
	const updatedAtIso = record.updatedAt.toISOString();
	const payload = {
		id: record.id,
		applicationId: record.applicationId,
		userId: record.userId,
		templateId: record.templateId,
		content: record.content,
		texFilePath: record.texFilePath,
		pdfFilePath: record.pdfFilePath,
		status: record.status,
		errorMessage: record.errorMessage,
		version: record.version,
		createdAt: createdAtIso,
		updatedAt: updatedAtIso,
	};
	return applicationCvSchema.parse(payload);
};

export const toApplicationDto = (record: TApplicationRecord): TApplication => {
	const appliedAtIso = record.appliedAt ? record.appliedAt.toISOString() : null;
	const createdAtIso = record.createdAt.toISOString();
	const updatedAtIso = record.updatedAt.toISOString();
	const mappedCv = record.cv ? toApplicationCvDto(record.cv) : null;
	const payload = {
		id: record.id,
		userId: record.userId,
		jobSearchId: record.jobSearchId,
		source: record.source,
		jobUrl: record.jobUrl,
		jobTitle: record.jobTitle,
		companyName: record.companyName,
		location: record.location,
		salaryMin: record.salaryMin,
		salaryMax: record.salaryMax,
		salaryCurrency: record.salaryCurrency,
		jobSummary: record.jobSummary,
		applyType: record.applyType,
		applyUrl: record.applyUrl,
		emailTo: record.emailTo,
		emailSubject: record.emailSubject,
		emailBody: record.emailBody,
		status: record.status,
		errorMessage: record.errorMessage,
		appliedAt: appliedAtIso,
		version: record.version,
		createdAt: createdAtIso,
		updatedAt: updatedAtIso,
		cv: mappedCv,
	};
	return applicationSchema.parse(payload);
};

export const toApplicationNoteDto = (
	record: TApplicationNoteRecord,
): TApplicationNote => {
	const createdAtIso = record.createdAt.toISOString();
	const updatedAtIso = record.updatedAt.toISOString();
	const payload = {
		id: record.id,
		applicationId: record.applicationId,
		userId: record.userId,
		category: record.category,
		title: record.title,
		content: record.content,
		version: record.version,
		createdAt: createdAtIso,
		updatedAt: updatedAtIso,
	};
	return applicationNoteSchema.parse(payload);
};
