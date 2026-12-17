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
