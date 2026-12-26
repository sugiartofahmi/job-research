import type { JSX } from "@solidjs/web";
import { type Component, createMemo, For, Show } from "solid-js";
import { cn } from "../lib/utils.ts";
import { formatCompactNumber } from "./chart-math.ts";

export type TLinePoint = {
	label: string;
	value: number;
};

export type TLineChartProps = {
	points: readonly TLinePoint[];
	height?: number;
	formatValue?: (value: number) => string;
	formatLabel?: (label: string) => string;
	emptyMessage?: string;
	class?: string;
};

type TGridLine = {
	y: number;
	label: string;
};

type TXTick = {
	x: number;
	y: number;
	label: string;
};

type TLineModel = {
	hasEnoughData: boolean;
	height: number;
	linePath: string;
	areaPath: string;
	gridLines: readonly TGridLine[];
	xTicks: readonly TXTick[];
	lastX: number;
	lastY: number;
};

const PAD_LEFT = 56;
const PAD_RIGHT = 24;
const PAD_TOP = 20;
const PAD_BOTTOM = 32;
const WIDTH = 640;
const GRID_STEPS = 4;

const defaultFormatLabel = (label: string): string => label;

export const LineChart: Component<TLineChartProps> = (props): JSX.Element => {
	const emptyMessage = (): string =>
		props.emptyMessage ?? "No trend data available.";

	const chartModel = createMemo((): TLineModel => {
		const points = props.points;
		const chartHeight = props.height ?? 240;
		const formatValue = props.formatValue ?? formatCompactNumber;
		const formatLabel = props.formatLabel ?? defaultFormatLabel;
		const hasEnoughData = points.length >= 2;

		if (!hasEnoughData) {
			return {
				hasEnoughData: false,
				height: chartHeight,
				linePath: "",
				areaPath: "",
				gridLines: [],
				xTicks: [],
				lastX: 0,
				lastY: 0,
			};
		}

		const values = points.map((point): number => point.value);
		const maxValue = Math.max(...values, 1);
		const innerWidth = WIDTH - PAD_LEFT - PAD_RIGHT;
		const innerHeight = chartHeight - PAD_TOP - PAD_BOTTOM;

		const xAt = (pointIndex: number): number => {
			const ratio = pointIndex / (points.length - 1);
			const offset = ratio * innerWidth;
			return PAD_LEFT + offset;
		};

		const yAt = (value: number): number => {
			const ratio = value / maxValue;
			const offset = ratio * innerHeight;
			return PAD_TOP + innerHeight - offset;
		};

		const lineSegments = points.map((point, pointIndex): string => {
			const isFirst = pointIndex === 0;
			const prefix = isFirst ? "M" : "L";
			const coordX = xAt(pointIndex);
			const coordY = yAt(point.value);
			return `${prefix} ${coordX} ${coordY}`;
		});
		const linePath = lineSegments.join(" ");

		const lastIndex = points.length - 1;
		const bottomY = PAD_TOP + innerHeight;
		const firstX = xAt(0);
		const lastX = xAt(lastIndex);
		const areaPath = `${linePath} L ${lastX} ${bottomY} L ${firstX} ${bottomY} Z`;

		const gridLines = Array.from(
			{ length: GRID_STEPS + 1 },
			(_, stepIndex): TGridLine => {
				const fraction = (GRID_STEPS - stepIndex) / GRID_STEPS;
				const value = maxValue * fraction;
				const lineY = PAD_TOP + (stepIndex * innerHeight) / GRID_STEPS;
				const label = formatValue(value);
				return { y: lineY, label };
			},
		);

		const isFewPoints = points.length <= 4;
		const middleIndex = Math.floor(points.length / 2);
		const xIndexes = isFewPoints
			? points.map((_, pointIndex): number => pointIndex)
			: [0, middleIndex, lastIndex];

		const xTicks: TXTick[] = [];
		for (const tickIndex of xIndexes) {
			const point = points[tickIndex];
			const hasPoint = !!point;
			if (!hasPoint) continue;
			const label = formatLabel(point.label);
			const tickX = xAt(tickIndex);
			const tickY = chartHeight - 10;
			xTicks.push({ x: tickX, y: tickY, label });
		}

		const lastPoint = points[lastIndex];
		const lastPointValue = lastPoint?.value ?? 0;
		const lastY = yAt(lastPointValue);

		return {
			hasEnoughData: true,
			height: chartHeight,
			linePath,
			areaPath,
			gridLines,
			xTicks,
			lastX,
			lastY,
		};
	});

	return (
		<Show
			when={chartModel().hasEnoughData}
			fallback={
				<div
					class={cn(
						"flex h-[240px] items-center justify-center border border-input p-6 font-light text-muted-foreground text-sm",
						props.class,
					)}
				>
					{emptyMessage()}
				</div>
			}
		>
			<div class={cn("w-full", props.class)}>
				<svg
					viewBox={`0 0 ${WIDTH} ${chartModel().height}`}
					preserveAspectRatio="none"
					role="img"
					aria-label="Line trend chart"
					class="h-auto w-full"
				>
					<defs>
						<linearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1">
							<stop
								offset="0%"
								stop-color="currentColor"
								stop-opacity="0.25"
								class="text-primary"
							/>
							<stop
								offset="100%"
								stop-color="currentColor"
								stop-opacity="0.02"
								class="text-primary"
							/>
						</linearGradient>
					</defs>

					<For each={chartModel().gridLines}>
						{(gridLine): JSX.Element => (
							<g>
								<line
									x1={PAD_LEFT}
									y1={gridLine.y}
									x2={WIDTH - PAD_RIGHT}
									y2={gridLine.y}
									stroke="currentColor"
									stroke-opacity="0.1"
									stroke-width="1"
								/>
								<text
									x={PAD_LEFT - 8}
									y={gridLine.y + 4}
									text-anchor="end"
									class="fill-current text-[10px] text-muted-foreground"
									opacity="0.7"
								>
									{gridLine.label}
								</text>
							</g>
						)}
					</For>

					<path d={chartModel().areaPath} fill="url(#chartGradient)" />
					<path
						d={chartModel().linePath}
						fill="none"
						stroke="currentColor"
						stroke-width="2"
						stroke-linejoin="round"
						stroke-linecap="round"
						class="text-primary"
					/>

					<circle
						cx={chartModel().lastX}
						cy={chartModel().lastY}
						r="4"
						fill="currentColor"
						stroke="var(--color-background, #ffffff)"
						stroke-width="2"
						class="text-primary"
					/>

					<For each={chartModel().xTicks}>
						{(tick): JSX.Element => (
							<text
								x={tick.x}
								y={tick.y}
								text-anchor="middle"
								class="fill-current text-[10px] text-muted-foreground"
								opacity="0.7"
							>
								{tick.label}
							</text>
						)}
					</For>
				</svg>
			</div>
		</Show>
	);
};
