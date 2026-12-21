import {
	CREDIT_REFERENCE_TYPE,
	CREDIT_TRANSACTION_TYPE,
	type TCreditAdjustInput,
	type TCreditBalance,
} from "@app/schemas";
import { Effect } from "effect";
import {
	CreditRepo,
	type TCreditRepoId,
	type TCreditTransactionInsertInput,
} from "#/credit/domain/credit.ts";
import { logger } from "#/platform/observability/logger.ts";
import {
	EBadRequest,
	type EConflict,
	type EDatabase,
	ENotFound,
} from "#/shared/errors.ts";

export const creditAdjust = Effect.fn("creditAdjust")(function* (
	input: TCreditAdjustInput,
	actorId?: string,
): Effect.fn.Return<
	TCreditBalance,
	EBadRequest | ENotFound | EConflict | EDatabase,
	TCreditRepoId
> {
	const isNotInteger = !Number.isInteger(input.amount);
	const isZeroAmount = input.amount === 0;
	const isInvalidAmount = isNotInteger || isZeroAmount;
	if (isInvalidAmount) {
		const invalidAmountError = new EBadRequest({
			message: "Amount must be a non-zero integer",
		});
		return yield* invalidAmountError;
	}

	const creditRepo = yield* CreditRepo;
	const updatedAccount = yield* creditRepo.applyBalanceDelta(
		input.userId,
		input.amount,
	);
	const isUpdateMissing = !updatedAccount;
	if (isUpdateMissing) {
		const existingAccount = yield* creditRepo.findAccountByUserId(input.userId);
		const isAccountMissing = !existingAccount;
		if (isAccountMissing) {
			const notFoundError = new ENotFound({
				message: "Credit account not found",
			});
			return yield* notFoundError;
		}
		const insufficientError = new EBadRequest({
			message: "Insufficient credits",
		});
		return yield* insufficientError;
	}

	const isPositiveDelta = input.amount > 0;
	const transactionType = isPositiveDelta
		? CREDIT_TRANSACTION_TYPE.CREDIT
		: CREDIT_TRANSACTION_TYPE.DEBIT;
	const absoluteAmount = Math.abs(input.amount);
	const hasReferenceId = !!input.referenceId;
	const referenceType = hasReferenceId ? CREDIT_REFERENCE_TYPE.USER : null;

	const transactionInput: TCreditTransactionInsertInput = {
		creditId: updatedAccount.id,
		userId: input.userId,
		type: transactionType,
		amount: absoluteAmount,
		balanceAfter: updatedAccount.balance,
		category: input.category,
		referenceType,
		referenceId: input.referenceId ?? null,
		createdBy: actorId ?? null,
	};

	const insertEffect = creditRepo.insertTransaction(transactionInput);
	yield* insertEffect.pipe(
		Effect.catch((insertError) =>
			Effect.gen(function* () {
				const rollbackEffect = creditRepo.applyBalanceDelta(
					input.userId,
					-input.amount,
				);
				yield* rollbackEffect.pipe(
					Effect.catch((compensationCause) => {
						const logMeta = {
							err: compensationCause,
							userId: input.userId,
							amount: input.amount,
						};
						logger.error(logMeta, "credit.adjust.compensation_failed");
						return Effect.succeed(null);
					}),
				);
				return yield* Effect.fail(insertError);
			}),
		),
	);

	return { balance: updatedAccount.balance };
});
