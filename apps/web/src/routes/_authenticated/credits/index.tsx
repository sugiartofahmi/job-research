import { Guard } from "@app/components/guard/guard";
import { Badge } from "@app/components/ui/badge";
import { Button } from "@app/components/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@app/components/ui/card";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@app/components/ui/table";
import { formatDateTime, orDash } from "@app/format";
import { CREDIT_MESSAGE, TABLE_MESSAGE } from "@app/messages";
import { PERMISSION } from "@app/permissions";
import {
	CREDIT_COST,
	CREDIT_TRANSACTION_CATEGORY,
	CREDIT_TRANSACTION_TYPE,
	type TCreditTransactionCategory,
	type TCreditTransactionType,
} from "@app/schemas";
import { ChevronLeft, ChevronRight, Coins } from "@lucide/solid";
import type { JSX } from "@solidjs/web";
import { createFileRoute } from "@tanstack/solid-router";
import { type Component, For, Show } from "solid-js";
import { checkRoutePermissions } from "#/libs/auth/route-guard.ts";
import { EmptyState } from "#/routes/_authenticated/_components/empty-state.tsx";
import { PageTitle } from "#/routes/_authenticated/_components/page-title.tsx";
import { CreditAdjustForm } from "#/routes/_authenticated/credits/_components/credit-adjust-form.tsx";
import {
	CREDIT_PAGE_SIZE,
	creditBalanceOptions,
	creditTransactionsOptions,
	useCreditBalance,
	useCreditTransactions,
} from "#/routes/_authenticated/credits/_hooks/use-credits.ts";
import { ListPageSkeleton } from "#/routes/_components/list-page-skeleton.tsx";

const CATEGORY_LABELS: Record<TCreditTransactionCategory, string> = {
	[CREDIT_TRANSACTION_CATEGORY.SIGNUP_BONUS]:
		CREDIT_MESSAGE.CATEGORY_SIGNUP_BONUS,
	[CREDIT_TRANSACTION_CATEGORY.PARSE_CV]: CREDIT_MESSAGE.CATEGORY_PARSE_CV,
	[CREDIT_TRANSACTION_CATEGORY.SEARCH]: CREDIT_MESSAGE.CATEGORY_SEARCH,
	[CREDIT_TRANSACTION_CATEGORY.APPLICATION_PROCESS]:
		CREDIT_MESSAGE.CATEGORY_APPLICATION_PROCESS,
	[CREDIT_TRANSACTION_CATEGORY.REFUND]: CREDIT_MESSAGE.CATEGORY_REFUND,
	[CREDIT_TRANSACTION_CATEGORY.ADMIN_ADJUSTMENT]:
		CREDIT_MESSAGE.CATEGORY_ADMIN_ADJUSTMENT,
};

const ACTION_COSTS = [
	{ label: CREDIT_MESSAGE.COST_PARSE_CV, cost: CREDIT_COST.PARSE_CV },
	{ label: CREDIT_MESSAGE.COST_SEARCH, cost: CREDIT_COST.SEARCH },
	{
		label: CREDIT_MESSAGE.COST_APPLICATION,
		cost: CREDIT_COST.APPLICATION_PROCESS,
	},
	{ label: CREDIT_MESSAGE.COST_RECOMPILE, cost: CREDIT_COST.RECOMPILE_CV },
] as const;

const transactionTypeLabel = (type: TCreditTransactionType): string => {
	const isCredit = type === CREDIT_TRANSACTION_TYPE.CREDIT;
	return isCredit ? CREDIT_MESSAGE.TYPE_CREDIT : CREDIT_MESSAGE.TYPE_DEBIT;
};

const formatTransactionAmount = (
	type: TCreditTransactionType,
	amount: number,
): string => {
	const isCredit = type === CREDIT_TRANSACTION_TYPE.CREDIT;
	const prefix = isCredit ? "+" : "-";
	return `${prefix}${amount}`;
};

const CreditsPage: Component = (): JSX.Element => {
	const balance = useCreditBalance();
	const transactions = useCreditTransactions();

	return (
		<div class="flex flex-col gap-6">
			<PageTitle>{CREDIT_MESSAGE.TITLE}</PageTitle>
			<div class="grid gap-6 md:grid-cols-2">
				<Card>
					<CardHeader>
						<CardTitle class="flex items-center gap-2">
							<Coins class="size-5 text-amber-500" />
							{CREDIT_MESSAGE.BALANCE_TITLE}
						</CardTitle>
						<CardDescription>
							{CREDIT_MESSAGE.BALANCE_DESCRIPTION}
						</CardDescription>
					</CardHeader>
					<CardContent>
						<div class="flex items-baseline gap-2">
							<span class="text-4xl font-bold tabular-nums">
								{balance().balance}
							</span>
							<span class="text-sm text-muted-foreground">
								{CREDIT_MESSAGE.CREDITS_UNIT}
							</span>
						</div>
					</CardContent>
				</Card>
				<Card>
					<CardHeader>
						<CardTitle>{CREDIT_MESSAGE.COSTS_TITLE}</CardTitle>
						<CardDescription>
							{CREDIT_MESSAGE.COSTS_DESCRIPTION}
						</CardDescription>
					</CardHeader>
					<CardContent>
						<dl class="grid grid-cols-2 gap-3 text-sm">
							<For each={ACTION_COSTS}>
								{(entry): JSX.Element => (
									<div class="flex items-center justify-between rounded-lg border px-3 py-2">
										<dt class="text-muted-foreground">{entry.label}</dt>
										<dd class="font-semibold tabular-nums">{entry.cost}</dd>
									</div>
								)}
							</For>
						</dl>
					</CardContent>
				</Card>
			</div>

			<Guard permissions={[PERMISSION.CREDIT_ADJUST]}>
				<CreditAdjustForm />
			</Guard>

			<Card>
				<CardHeader>
					<CardTitle>{CREDIT_MESSAGE.TRANSACTIONS_TITLE}</CardTitle>
				</CardHeader>
				<CardContent class="flex flex-col gap-4">
					<Show when={transactions.isError()}>
						<p class="text-sm text-destructive">
							{transactions.errorMessage()}
						</p>
					</Show>
					<Table>
						<TableHeader>
							<TableRow>
								<TableHead>{CREDIT_MESSAGE.COLUMN_DATE}</TableHead>
								<TableHead>{CREDIT_MESSAGE.COLUMN_TYPE}</TableHead>
								<TableHead>{CREDIT_MESSAGE.COLUMN_CATEGORY}</TableHead>
								<TableHead class="text-right">
									{CREDIT_MESSAGE.COLUMN_AMOUNT}
								</TableHead>
								<TableHead class="text-right">
									{CREDIT_MESSAGE.COLUMN_BALANCE_AFTER}
								</TableHead>
								<TableHead>{CREDIT_MESSAGE.COLUMN_REFERENCE}</TableHead>
							</TableRow>
						</TableHeader>
						<TableBody>
							<For
								each={transactions.items()}
								fallback={
									<TableRow>
										<TableCell colspan={6}>
											<EmptyState message={CREDIT_MESSAGE.TRANSACTIONS_EMPTY} />
										</TableCell>
									</TableRow>
								}
							>
								{(transaction): JSX.Element => {
									const isCredit =
										transaction.type === CREDIT_TRANSACTION_TYPE.CREDIT;
									const formattedDate = formatDateTime(transaction.createdAt);
									const formattedAmount = formatTransactionAmount(
										transaction.type,
										transaction.amount,
									);
									const typeLabel = transactionTypeLabel(transaction.type);
									const categoryLabel = CATEGORY_LABELS[transaction.category];
									const referenceLabel = orDash(transaction.referenceId);

									return (
										<TableRow>
											<TableCell class="whitespace-nowrap text-muted-foreground">
												{formattedDate}
											</TableCell>
											<TableCell>
												<Badge variant={isCredit ? "default" : "outline"}>
													{typeLabel}
												</Badge>
											</TableCell>
											<TableCell>{categoryLabel}</TableCell>
											<TableCell class="text-right font-medium tabular-nums">
												{formattedAmount}
											</TableCell>
											<TableCell class="text-right tabular-nums">
												{transaction.balanceAfter}
											</TableCell>
											<TableCell class="text-muted-foreground">
												{referenceLabel}
											</TableCell>
										</TableRow>
									);
								}}
							</For>
						</TableBody>
					</Table>
					<div class="flex items-center justify-between text-sm text-muted-foreground">
						<span>
							{TABLE_MESSAGE.PAGE} {transactions.page()} {TABLE_MESSAGE.OF}{" "}
							{transactions.totalPages()} ({transactions.total()})
						</span>
						<div class="flex items-center gap-2">
							<Button
								variant="outline"
								size="sm"
								disabled={
									!transactions.hasPrevious() || transactions.isPending()
								}
								onClick={transactions.goPrevious}
							>
								<ChevronLeft class="size-4" />
								{CREDIT_MESSAGE.PAGE_PREVIOUS}
							</Button>
							<Button
								variant="outline"
								size="sm"
								disabled={!transactions.hasNext() || transactions.isPending()}
								onClick={transactions.goNext}
							>
								{CREDIT_MESSAGE.PAGE_NEXT}
								<ChevronRight class="size-4" />
							</Button>
						</div>
					</div>
				</CardContent>
			</Card>
		</div>
	);
};

const CreditsPending: Component = (): JSX.Element => (
	<ListPageSkeleton toolbar={false} columns={6} />
);

export const Route = createFileRoute("/_authenticated/credits/")({
	beforeLoad: checkRoutePermissions({
		permissions: [PERMISSION.CREDIT_READ],
	}),
	loader: ({ context }) => {
		const balanceOptions = creditBalanceOptions();
		const transactionsOptions = creditTransactionsOptions({
			page: 1,
			pageSize: CREDIT_PAGE_SIZE,
		});
		return Promise.all([
			context.queryClient.ensureQueryData(balanceOptions),
			context.queryClient.ensureQueryData(transactionsOptions),
		]);
	},
	component: CreditsPage,
	pendingComponent: CreditsPending,
});
