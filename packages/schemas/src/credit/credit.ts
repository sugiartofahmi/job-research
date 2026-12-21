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

import { z } from "zod";
import { paginated, paginationSchema } from "../shared/pagination.ts";

export const creditBalanceSchema = z.object({
	balance: z.number().int().min(0),
});
export type TCreditBalance = z.infer<typeof creditBalanceSchema>;

export const creditTransactionSchema = z.object({
	id: z.uuid(),
	userId: z.string().min(1),
	type: z.enum([CREDIT_TRANSACTION_TYPE.CREDIT, CREDIT_TRANSACTION_TYPE.DEBIT]),
	category: z.enum([
		CREDIT_TRANSACTION_CATEGORY.SIGNUP_BONUS,
		CREDIT_TRANSACTION_CATEGORY.PARSE_CV,
		CREDIT_TRANSACTION_CATEGORY.SEARCH,
		CREDIT_TRANSACTION_CATEGORY.APPLICATION_PROCESS,
		CREDIT_TRANSACTION_CATEGORY.REFUND,
		CREDIT_TRANSACTION_CATEGORY.ADMIN_ADJUSTMENT,
	]),
	amount: z.number().int(),
	balanceAfter: z.number().int().min(0),
	referenceType: z
		.enum([
			CREDIT_REFERENCE_TYPE.USER,
			CREDIT_REFERENCE_TYPE.PROFILE,
			CREDIT_REFERENCE_TYPE.JOB_SEARCH,
			CREDIT_REFERENCE_TYPE.APPLICATION,
		])
		.nullable(),
	referenceId: z.string().nullable(),
	createdAt: z.iso.datetime(),
});
export type TCreditTransaction = z.infer<typeof creditTransactionSchema>;

export const creditTransactionsInputSchema = paginationSchema;
export type TCreditTransactionsInput = z.infer<
	typeof creditTransactionsInputSchema
>;

export const creditTransactionsListSchema = paginated(creditTransactionSchema);
export type TCreditTransactionsList = z.infer<
	typeof creditTransactionsListSchema
>;

export const creditAdjustInputSchema = z.object({
	userId: z.string().min(1),
	amount: z
		.number()
		.int()
		.refine((value) => value !== 0, {
			message: "Amount must not be zero",
		}),
	category: z
		.enum([
			CREDIT_TRANSACTION_CATEGORY.ADMIN_ADJUSTMENT,
			CREDIT_TRANSACTION_CATEGORY.REFUND,
		])
		.default(CREDIT_TRANSACTION_CATEGORY.ADMIN_ADJUSTMENT),
	referenceId: z.string().trim().min(1).optional(),
});
export type TCreditAdjustInput = z.infer<typeof creditAdjustInputSchema>;
