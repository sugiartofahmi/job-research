import { creditAdjust } from "#/credit/application/credit-adjust.ts";
import { creditBalanceGet } from "#/credit/application/credit-balance-get.ts";
import {
	creditDeduct,
	type TCreditDeductInput,
} from "#/credit/application/credit-deduct.ts";
import {
	creditRefund,
	type TCreditRefundInput,
} from "#/credit/application/credit-refund.ts";
import {
	CREDIT_INITIAL_BALANCE,
	creditSignupBonus,
} from "#/credit/application/credit-signup-bonus.ts";
import { creditTransactionsList } from "#/credit/application/credit-transactions-list.ts";
import {
	CreditRepo,
	type TCreditAccountRow,
	type TCreditRepo,
	type TCreditRepoId,
	type TCreditTransactionInsertInput,
	type TCreditTransactionRow,
} from "#/credit/domain/credit.ts";
import { creditRepoLayer } from "#/credit/infrastructure/credit-repository.ts";
import {
	creditRouterBuild,
	type TCreditRouter,
} from "#/credit/presentation/credit-router.ts";

export {
	CREDIT_INITIAL_BALANCE,
	CreditRepo,
	creditAdjust,
	creditBalanceGet,
	creditDeduct,
	creditRefund,
	creditSignupBonus,
	creditTransactionsList,
};

export type {
	TCreditAccountRow,
	TCreditDeductInput,
	TCreditRefundInput,
	TCreditRepo,
	TCreditRepoId,
	TCreditRouter,
	TCreditTransactionInsertInput,
	TCreditTransactionRow,
};

export const creditModule: {
	layer: typeof creditRepoLayer;
	routerBuild: typeof creditRouterBuild;
} = {
	layer: creditRepoLayer,
	routerBuild: creditRouterBuild,
};
