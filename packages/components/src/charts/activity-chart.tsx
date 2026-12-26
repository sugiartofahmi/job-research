import type { JSX } from "@solidjs/web";
import { type Component, createMemo, createSignal, For, Show } from "solid-js";
import { cn } from "../lib/utils.ts";

export type TActivityChartPoint = {
	date: string;
	primary: number;
	secondary: number;
};

export type TActivityChartProps = {
	points: readonly TActivityChartPoint[];
	primaryLabel?: string;
	secondaryLabel?: string;
	emptyMessage?: string;
	class?: string;
};

type TChartDot = {
	date: string;
	cx: number;
	cy: number;
};

type TChartModel = {
	isEmpty: boolean;
	count: number;
	secondaryAreaPath: string;
	primaryLinePath: string;
	dots: readonly TChartDot[];
	firstDateLabel: string;
	lastDateLabel: string;
	xAt: (pointIndex: number) => number;
};

type THoverGuide = {
	lineX: number;
	point: TActivityChartPoint;
	formattedDate: string;
};

const WIDTH = 640;
const HEIGHT = 200;
const PAD_X = 12;
const PAD_TOP = 14;
const PLOT_WIDTH = WIDTH - PAD_X * 2;
const BASELINE = HEIGHT - 26;
const PLOT_HEIGHT = BASELINE - PAD_TOP;

const formatShortDate = (iso: string): string => {
	const trimmedIso = iso.trim();
	const hasIso = trimmedIso.length > 0;
	if (!hasIso) return "";
	const parsed = new Date(`${iso}T00:00:00Z`);
	const timeValue = parsed.getTime();
	const isInvalidNumber = Number.isNaN(timeValue);
	const isValidDate = !isInvalidNumber;
	if (!isValidDate) return iso;
	const formatter = new Intl.DateTimeFormat("en-US", {
		month: "short",
		day: "numeric",
		timeZone: "UTC",
	});
	return formatter.format(parsed);
};

export const ActivityChart: Component<TActivityChartProps> = (
	props,
): JSX.Element => {
	let svgElement: SVGSVGElement | undefined;
	const [hoverIndex, setHoverIndex] = createSignal<number | null>(null);

	const primaryLabel = (): string => props.primaryLabel ?? "Processed";
	const secondaryLabel = (): string => props.secondaryLabel ?? "Received";
	const emptyMessage = (): string =>
		props.emptyMessage ?? "No activity recorded in this period.";

	const chartModel = createMemo((): TChartModel => {
		const points = props.points;
		let totalSum = 0;
		let maxY = 1;
		for (const point of points) {
			totalSum += point.primary + point.secondary;
			const localMax = Math.max(point.primary, point.secondary);
			const isHigher = localMax > maxY;
			if (isHigher) maxY = localMax;
		}
		const hasNoPoints = points.length === 0;
		const hasZeroTotal = totalSum === 0;
		const isEmpty = hasNoPoints || hasZeroTotal;
		const count = points.length;

		const xAt = (pointIndex: number): number => {
			const isSingle = count <= 1;
			return isSingle
				? PAD_X + PLOT_WIDTH / 2
				: PAD_X + (pointIndex / (count - 1)) * PLOT_WIDTH;
		};
		const yAt = (value: number): number =>
			PAD_TOP + (1 - value / maxY) * PLOT_HEIGHT;

		if (isEmpty) {
			return {
				isEmpty: true,
				count,
				secondaryAreaPath: "",
				primaryLinePath: "",
				dots: [],
				firstDateLabel: "",
				lastDateLabel: "",
				xAt,
			};
		}

		const secondaryCoords = points.map((point, pointIndex): string => {
			const coordX = xAt(pointIndex);
			const coordY = yAt(point.secondary);
			return `${coordX},${coordY}`;
		});
		const joinedSecondary = secondaryCoords.join(" L ");
		const lastX = xAt(count - 1);
		const secondaryAreaPath = `M ${PAD_X},${BASELINE} L ${joinedSecondary} L ${lastX},${BASELINE} Z`;

		const primaryCoords = points.map((point, pointIndex): string => {
			const coordX = xAt(pointIndex);
			const coordY = yAt(point.primary);
			return `${coordX},${coordY}`;
		});
		const joinedPrimary = primaryCoords.join(" L ");
		const primaryLinePath = `M ${joinedPrimary}`;

		const dots = points.map(
			(point, pointIndex): TChartDot => ({
				date: point.date,
				cx: xAt(pointIndex),
				cy: yAt(point.primary),
			}),
		);

		const firstDate = points[0]?.date ?? "";
		const lastDate = points[count - 1]?.date ?? "";
		const firstDateLabel = formatShortDate(firstDate);
		const lastDateLabel = formatShortDate(lastDate);

		return {
			isEmpty: false,
			count,
			secondaryAreaPath,
			primaryLinePath,
			dots,
			firstDateLabel,
			lastDateLabel,
			xAt,
		};
	});

	const handlePointerMove = (event: PointerEvent): void => {
		const currentSvg = svgElement;
		const hasSvg = !!currentSvg;
		if (!hasSvg) return;
		const rect = currentSvg.getBoundingClientRect();
		const hasValidRect = rect.width > 0;
		if (!hasValidRect) return;
		const model = chartModel();
		const hasPoints = model.count > 0;
		if (!hasPoints) return;
		const fraction = (event.clientX - rect.left) / rect.width;
		const rawIndex = Math.round(fraction * (model.count - 1));
		const lowerBoundedIndex = Math.max(0, rawIndex);
		const clampedIndex = Math.min(model.count - 1, lowerBoundedIndex);
		setHoverIndex(clampedIndex);
	};

	const hoverGuide = createMemo((): THoverGuide | undefined => {
		const currentHoverIndex = hoverIndex();
		const hasHoverIndex = currentHoverIndex !== null;
		if (!hasHoverIndex) return undefined;
		const point = props.points[currentHoverIndex];
		const hasPoint = !!point;
		if (!hasPoint) return undefined;
		const model = chartModel();
		const lineX = model.xAt(currentHoverIndex);
		const formattedDate = formatShortDate(point.date);
		return { lineX, point, formattedDate };
	});

	const ariaLabel = (): string => {
		const model = chartModel();
		return `${secondaryLabel()} and ${primaryLabel()} over ${model.count} days`;
	};

	return (
		<Show
			when={!chartModel().isEmpty}
			fallback={
				<p
					data-slot="activity-chart-empty"
					class={cn(
						"flex h-[200px] items-center justify-center text-muted-foreground text-sm",
						props.class,
					)}
				>
					{emptyMessage()}
				</p>
			}
		>
			<div
				data-slot="activity-chart"
				class={cn("flex flex-col gap-3", props.class)}
			>
				<div class="flex items-center gap-4 text-muted-foreground text-xs">
					<span class="inline-flex items-center gap-1.5">
						<span class="inline-block h-2 w-3 bg-muted-foreground/30" />
						{secondaryLabel()}
					</span>
					<span class="inline-flex items-center gap-1.5">
						<span class="inline-block h-0.5 w-3 bg-primary" />
						{primaryLabel()}
					</span>
				</div>
				<div class="relative">
					<svg
						ref={(element): void => {
							svgElement = element;
						}}
						viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
						width="100%"
						role="img"
						aria-label={ariaLabel()}
						class="touch-none"
						onPointerMove={handlePointerMove}
						onPointerLeave={(): void => {
							setHoverIndex(null);
						}}
					>
						<line
							x1={PAD_X}
							y1={BASELINE}
							x2={WIDTH - PAD_X}
							y2={BASELINE}
							stroke="var(--color-border)"
						/>
						<path
							d={chartModel().secondaryAreaPath}
							fill="var(--color-muted-foreground)"
							opacity={0.15}
						/>
						<path
							d={chartModel().primaryLinePath}
							fill="none"
							stroke="var(--color-primary)"
							stroke-width={2}
							stroke-linejoin="round"
						/>
						<For each={chartModel().dots}>
							{(dot, indexAccessor): JSX.Element => (
								<circle
									cx={dot.cx}
									cy={dot.cy}
									r={hoverIndex() === indexAccessor() ? 4 : 2.5}
									fill="var(--color-primary)"
								/>
							)}
						</For>
						<Show when={hoverGuide()}>
							{(guide): JSX.Element => (
								<line
									x1={guide().lineX}
									y1={PAD_TOP}
									x2={guide().lineX}
									y2={BASELINE}
									stroke="var(--color-border)"
								/>
							)}
						</Show>
						<text
							x={PAD_X}
							y={HEIGHT - 8}
							fill="var(--color-muted-foreground)"
							font-size="11"
						>
							{chartModel().firstDateLabel}
						</text>
						<text
							x={WIDTH - PAD_X}
							y={HEIGHT - 8}
							text-anchor="end"
							fill="var(--color-muted-foreground)"
							font-size="11"
						>
							{chartModel().lastDateLabel}
						</text>
					</svg>
					<Show when={hoverGuide()}>
						{(guide): JSX.Element => (
							<div
								data-slot="activity-chart-tooltip"
								class="pointer-events-none absolute top-0 left-0 rounded border border-border bg-card px-2 py-1 text-xs shadow-sm"
							>
								<p class="font-medium text-foreground">
									{guide().formattedDate}
								</p>
								<p class="text-muted-foreground">
									{secondaryLabel()} {guide().point.secondary} ·{" "}
									{primaryLabel()} {guide().point.primary}
								</p>
							</div>
						)}
					</Show>
				</div>
			</div>
		</Show>
	);
};
