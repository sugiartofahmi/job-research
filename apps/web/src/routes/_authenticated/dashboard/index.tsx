import { Stagger, StaggerItem } from "@app/components/motion/stagger";
import { DASHBOARD_MESSAGE } from "@app/messages";
import type { JSX } from "@solidjs/web";
import { createFileRoute } from "@tanstack/solid-router";
import type { Component } from "solid-js";
import { ActivitySection } from "#/routes/_authenticated/dashboard/_components/activity-section.tsx";
import { DashboardSkeleton } from "#/routes/_authenticated/dashboard/_components/dashboard-skeleton.tsx";
import { HealthCard } from "#/routes/_authenticated/dashboard/_components/health-card.tsx";
import { QuickActions } from "#/routes/_authenticated/dashboard/_components/quick-actions.tsx";
import { StatCards } from "#/routes/_authenticated/dashboard/_components/stat-cards.tsx";
import { useHealth } from "#/routes/health/_hooks/use-health.ts";

const DashboardPage: Component = (): JSX.Element => {
	const health = useHealth();

	return (
		<Stagger class="flex flex-col gap-6">
			<StaggerItem>
				<h1 class="text-xl font-semibold">{DASHBOARD_MESSAGE.TITLE}</h1>
			</StaggerItem>
			<StaggerItem>
				<StatCards />
			</StaggerItem>
			<StaggerItem class="grid gap-4 lg:grid-cols-3">
				<ActivitySection />
				<Stagger class="flex flex-col gap-4">
					<StaggerItem>
						<HealthCard health={health()} />
					</StaggerItem>
					<StaggerItem>
						<QuickActions />
					</StaggerItem>
				</Stagger>
			</StaggerItem>
		</Stagger>
	);
};

export const Route = createFileRoute("/_authenticated/dashboard/")({
	component: DashboardPage,
	pendingComponent: DashboardSkeleton,
});
