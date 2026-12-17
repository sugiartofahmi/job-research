import type { JSX } from "@solidjs/web";
import type { Component } from "solid-js";
import { Stagger, StaggerItem } from "@app/components/motion/stagger";
import { HEALTH_MESSAGE } from "@app/messages";
import { createFileRoute } from "@tanstack/solid-router";
import { HealthPanel } from "#/routes/health/_components/health-panel.tsx";
import { useHealth } from "#/routes/health/_hooks/use-health.ts";

const HealthPage: Component = (): JSX.Element => {
	const health = useHealth();

	return (
		<Stagger class="flex min-h-screen flex-col items-center justify-center gap-6">
			<StaggerItem>
				<h1 class="text-xl font-semibold">{HEALTH_MESSAGE.TITLE}</h1>
			</StaggerItem>
			<StaggerItem>
				<HealthPanel {...health()} />
			</StaggerItem>
		</Stagger>
	);
};

export const Route = createFileRoute("/health/")({
	component: HealthPage,
});
