import { PERMISSION } from "@app/permissions";
import { creditAdjust } from "#/credit/application/credit-adjust.ts";
import { creditBalanceGet } from "#/credit/application/credit-balance-get.ts";
import { creditTransactionsList } from "#/credit/application/credit-transactions-list.ts";
import { implementer, permissionGuarded } from "#/platform/orpc/implementer.ts";
import {
	effectRun,
	effectRunTransactional,
} from "#/platform/orpc/run-effect.ts";

const creditRouter = implementer.credit.router({
	balance: permissionGuarded(PERMISSION.CREDIT_READ).credit.balance.handler(
		({ context }) => {
			const program = creditBalanceGet(context.session.user.id);
			return effectRun(context.runtime, program);
		},
	),

	transactions: permissionGuarded(
		PERMISSION.CREDIT_READ,
	).credit.transactions.handler(({ input, context }) => {
		const program = creditTransactionsList(context.session.user.id, input);
		return effectRun(context.runtime, program);
	}),

	adjust: permissionGuarded(PERMISSION.CREDIT_ADJUST).credit.adjust.handler(
		({ input, context }) => {
			const program = creditAdjust(input, context.session.user.id);
			return effectRunTransactional(context.runtime, program);
		},
	),
});

export type TCreditRouter = typeof creditRouter;

export const creditRouterBuild = (): TCreditRouter => creditRouter;
