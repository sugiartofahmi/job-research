import type { TSelectOption } from "@app/components/ui/select";
import {
	APPLICATION_APPLY_TYPE,
	APPLICATION_CV_STATUS,
	APPLICATION_NOTE_CATEGORY,
	APPLICATION_STATUS,
	EMPLOYMENT_TYPE,
	type TApplicationApplyType,
	type TApplicationCvStatus,
	type TApplicationNoteCategory,
	type TApplicationStatus,
} from "@app/schemas";

export const APPLICATION_POLL_INTERVAL_MS = 5_000;
export const APPLICATION_MANUAL_COST_CREDITS = 2;
export const APPLICATION_FILTER_ALL = "all";

export const APPLICATION_STATUS_LABEL: Record<TApplicationStatus, string> = {
	[APPLICATION_STATUS.QUEUED]: "Queued",
	[APPLICATION_STATUS.PROCESSING]: "Processing",
	[APPLICATION_STATUS.READY]: "Ready",
	[APPLICATION_STATUS.FAILED]: "Failed",
	[APPLICATION_STATUS.APPLIED]: "Applied",
	[APPLICATION_STATUS.SCREENING]: "Screening",
	[APPLICATION_STATUS.INTERVIEW]: "Interview",
	[APPLICATION_STATUS.OFFER]: "Offer",
	[APPLICATION_STATUS.REJECTED]: "Rejected",
	[APPLICATION_STATUS.GHOSTED]: "Ghosted",
};

export const APPLICATION_CV_STATUS_LABEL: Record<TApplicationCvStatus, string> =
	{
		[APPLICATION_CV_STATUS.PENDING]: "Pending",
		[APPLICATION_CV_STATUS.PROCESSING]: "Processing",
		[APPLICATION_CV_STATUS.READY]: "Ready",
		[APPLICATION_CV_STATUS.FAILED]: "Failed",
	};

export const APPLICATION_NOTE_CATEGORY_LABEL: Record<
	TApplicationNoteCategory,
	string
> = {
	[APPLICATION_NOTE_CATEGORY.NOTE]: "Note",
	[APPLICATION_NOTE_CATEGORY.FEEDBACK]: "Feedback",
	[APPLICATION_NOTE_CATEGORY.STATUS_CHANGE]: "Status Change",
};

export const APPLICATION_APPLY_TYPE_LABEL: Record<
	TApplicationApplyType,
	string
> = {
	[APPLICATION_APPLY_TYPE.EMAIL]: "Email",
	[APPLICATION_APPLY_TYPE.FORM]: "Application Form",
};

export const APPLICATION_STATUS_LIST: readonly TApplicationStatus[] = [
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
];

export const APPLICATION_STATUS_OPTIONS: readonly TSelectOption[] =
	APPLICATION_STATUS_LIST.map((status) => ({
		value: status,
		label: APPLICATION_STATUS_LABEL[status],
	}));

export const APPLICATION_NOTE_CATEGORY_OPTIONS: readonly TSelectOption[] = [
	{
		value: APPLICATION_NOTE_CATEGORY.NOTE,
		label: APPLICATION_NOTE_CATEGORY_LABEL[APPLICATION_NOTE_CATEGORY.NOTE],
	},
	{
		value: APPLICATION_NOTE_CATEGORY.FEEDBACK,
		label: APPLICATION_NOTE_CATEGORY_LABEL[APPLICATION_NOTE_CATEGORY.FEEDBACK],
	},
	{
		value: APPLICATION_NOTE_CATEGORY.STATUS_CHANGE,
		label:
			APPLICATION_NOTE_CATEGORY_LABEL[APPLICATION_NOTE_CATEGORY.STATUS_CHANGE],
	},
];

export const APPLICATION_EMPLOYMENT_TYPE_OPTIONS: readonly TSelectOption[] = [
	{ value: EMPLOYMENT_TYPE.FULL_TIME, label: EMPLOYMENT_TYPE.FULL_TIME },
	{ value: EMPLOYMENT_TYPE.CONTRACT, label: EMPLOYMENT_TYPE.CONTRACT },
	{ value: EMPLOYMENT_TYPE.FREELANCE, label: EMPLOYMENT_TYPE.FREELANCE },
	{ value: EMPLOYMENT_TYPE.INTERNSHIP, label: EMPLOYMENT_TYPE.INTERNSHIP },
	{ value: EMPLOYMENT_TYPE.PART_TIME, label: EMPLOYMENT_TYPE.PART_TIME },
];

export const APPLICATION_MESSAGE = {
	TITLE: "Applications",
	DESCRIPTION:
		"Track tailored job applications, customize CVs, and manage interview notes.",
	EMPTY: "No applications match the current filter.",
	BACK: "Back to Applications",
	MANUAL_TITLE: "Add Manual Application",
	MANUAL_DESCRIPTION:
		"Paste a job posting URL to extract details, tailor your CV, and draft an outreach message (2 credits).",
	MANUAL_URL_LABEL: "Job URL",
	MANUAL_URL_PLACEHOLDER: "https://example.com/jobs/senior-engineer",
	MANUAL_SUBMIT: "Submit (2 credits)",
	MANUAL_SUBMITTING: "Submitting...",
	MANUAL_QUEUED: "Application queued for processing",
	STATUS_UPDATED: "Application status updated",
	CV_SAVED: "CV content saved",
	CV_RECOMPILED: "CV PDF recompiled",
	DELETED: "Application deleted",
	NOTE_ADDED: "Note added",
	NOTE_DELETED: "Note deleted",
	COPIED: "Copied to clipboard",
	COPY_FAILED: "Failed to copy to clipboard",
	PDF_OPEN_FAILED: "Failed to open CV PDF",
	DELETE_TITLE: "Delete Application",
	DELETE_DESCRIPTION:
		"This permanently deletes the application, its tailored CV, and all notes.",
	DELETE_ACTION: "Delete Application",
	FILTER_ALL_LABEL: "All",
	COLUMN_ROLE: "Role & Company",
	COLUMN_SOURCE: "Source",
	COLUMN_STATUS: "Status",
	COLUMN_SALARY: "Salary",
	COLUMN_DATE: "Date",
	COLUMN_ACTIONS: "Actions",
	VIEW_DETAILS: "View",
	PENDING_TITLE: "Extracting job details...",
	PENDING_COMPANY: "Pending",
	JOB_SUMMARY_TITLE: "Job Summary & Apply Info",
	JOB_SUMMARY_EMPTY: "Job summary is not available yet.",
	APPLY_TYPE_LABEL: "Apply Method",
	APPLY_URL_LABEL: "Apply URL",
	EMAIL_TO_LABEL: "Email To",
	JOB_URL_LABEL: "Original Posting",
	EMAIL_DRAFT_TITLE: "Email Draft",
	EMAIL_SUBJECT_LABEL: "Subject",
	EMAIL_BODY_LABEL: "Body",
	COPY_SUBJECT: "Copy Subject",
	COPY_BODY: "Copy Body",
	CV_STUDIO_TITLE: "CV Studio",
	CV_STUDIO_DESCRIPTION:
		"Review and edit tailored CV sections, then recompile the PDF before applying.",
	CV_EMPTY_PENDING: "CV tailoring is currently in progress...",
	CV_EMPTY_NONE: "No CV has been generated for this application yet.",
	CV_SAVE: "Save CV",
	CV_SAVING: "Saving...",
	CV_RECOMPILE: "Recompile PDF",
	CV_RECOMPILING: "Compiling...",
	CV_OPEN_PDF: "Open / Download PDF",
	CV_OPENING_PDF: "Opening...",
	CV_HEADLINE: "Headline",
	CV_SUMMARY: "Summary",
	CV_SKILLS: "Skills",
	CV_ADD_SKILL: "Add Skill Group",
	CV_SKILL_CATEGORY: "Category",
	CV_SKILL_ITEMS: "Skills (comma-separated)",
	CV_EXPERIENCES: "Experiences",
	CV_ADD_EXPERIENCE: "Add Experience",
	CV_EXP_ROLE: "Role",
	CV_EXP_COMPANY: "Company",
	CV_EXP_TYPE: "Employment Type",
	CV_EXP_LOCATION: "Location",
	CV_EXP_START: "Start Date",
	CV_EXP_END: "End Date",
	CV_EXP_CURRENT: "Current Role",
	CV_EXP_BULLETS: "Highlights (one per line)",
	CV_PROJECTS: "Projects",
	CV_ADD_PROJECT: "Add Project",
	CV_PROJECT_NAME: "Project Name",
	CV_PROJECT_URL: "Project URL",
	CV_PROJECT_DESCRIPTION: "Description",
	CV_PROJECT_TECH: "Tech Stack (comma-separated)",
	CV_PROJECT_BULLETS: "Highlights (one per line)",
	CV_VALIDATION_ERROR: "Please complete all required CV fields before saving.",
	NOTES_TITLE: "Notes",
	NOTES_DESCRIPTION: "Keep track of recruiter feedback and interview updates.",
	NOTES_EMPTY: "No notes recorded yet.",
	NOTE_TITLE_LABEL: "Title",
	NOTE_TITLE_PLACEHOLDER: "Recruiter phone screen",
	NOTE_CATEGORY_LABEL: "Category",
	NOTE_CONTENT_LABEL: "Content",
	NOTE_CONTENT_PLACEHOLDER: "Write key takeaways or next steps...",
	NOTE_ADD_SUBMIT: "Add Note",
	NOTE_ADD_SUBMITTING: "Adding...",
	NOTE_DELETE_TITLE: "Delete Note",
	NOTE_DELETE_DESCRIPTION: "Remove this note from the application?",
	NOTE_DELETE_ACTION: "Delete",
} as const;
