export const CREDIT_INITIAL_BALANCE = 5;

export const CREDIT_COST = {
	PARSE_CV: 1,
	SEARCH: 1,
	APPLICATION_PROCESS: 2,
	RECOMPILE_CV: 0,
} as const;

export const CREDIT_TRANSACTION_TYPE = {
	CREDIT: "credit",
	DEBIT: "debit",
} as const;

export type TCreditTransactionType =
	(typeof CREDIT_TRANSACTION_TYPE)[keyof typeof CREDIT_TRANSACTION_TYPE];

export const CREDIT_TRANSACTION_CATEGORY = {
	SIGNUP_BONUS: "signup_bonus",
	PARSE_CV: "parse_cv",
	SEARCH: "search",
	APPLICATION_PROCESS: "application_process",
	REFUND: "refund",
	ADMIN_ADJUSTMENT: "admin_adjustment",
} as const;

export type TCreditTransactionCategory =
	(typeof CREDIT_TRANSACTION_CATEGORY)[keyof typeof CREDIT_TRANSACTION_CATEGORY];

export const CREDIT_REFERENCE_TYPE = {
	USER: "user",
	PROFILE: "profile",
	JOB_SEARCH: "job_search",
	APPLICATION: "application",
} as const;

export type TCreditReferenceType =
	(typeof CREDIT_REFERENCE_TYPE)[keyof typeof CREDIT_REFERENCE_TYPE];
