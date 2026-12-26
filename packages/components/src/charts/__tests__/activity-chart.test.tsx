import { cleanup, fireEvent, render, screen } from "@solidjs/testing-library";
import type { JSX } from "@solidjs/web";
import { flush } from "solid-js";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ActivityChart } from "../activity-chart.tsx";

describe("ActivityChart", () => {
	afterEach(cleanup);

	it("renders empty message when points array is empty or all zero", (): void => {
		render(
			(): JSX.Element => (
				<ActivityChart
					points={[{ date: "2026-03-01", primary: 0, secondary: 0 }]}
					emptyMessage="No activity found"
				/>
			),
		);
		const emptyText = screen.getByText("No activity found");
		expect(emptyText).toBeTruthy();
	});

	it("renders SVG chart paths and displays hover tooltip on pointer move", (): void => {
		render(
			(): JSX.Element => (
				<ActivityChart
					primaryLabel="Filed"
					secondaryLabel="Received"
					points={[
						{ date: "2026-03-01", primary: 4, secondary: 10 },
						{ date: "2026-03-02", primary: 8, secondary: 12 },
					]}
				/>
			),
		);

		const svg = screen.getByRole("img", {
			name: /Received and Filed over 2 days/i,
		});
		vi.spyOn(svg, "getBoundingClientRect").mockReturnValue({
			left: 0,
			top: 0,
			width: 200,
			height: 100,
			right: 200,
			bottom: 100,
			x: 0,
			y: 0,
			toJSON: () => ({}),
		});

		fireEvent.pointerMove(svg, { clientX: 180 });
		flush();
		const tooltipSummary = screen.getByText("Received 12 · Filed 8");
		expect(tooltipSummary).toBeTruthy();
	});
});
