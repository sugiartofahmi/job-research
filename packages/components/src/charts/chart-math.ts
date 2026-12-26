export const polarToCartesian = (
	centerX: number,
	centerY: number,
	radius: number,
	angleInDegrees: number,
): { x: number; y: number } => {
	const radians = ((angleInDegrees - 90) * Math.PI) / 180;
	const pointX = centerX + radius * Math.cos(radians);
	const pointY = centerY + radius * Math.sin(radians);
	return { x: pointX, y: pointY };
};

export const makeArcPath = (
	centerX: number,
	centerY: number,
	outerRadius: number,
	innerRadius: number,
	startDegrees: number,
	endDegrees: number,
): string => {
	const isLargeArc = endDegrees - startDegrees > 180;
	const largeArcFlag = isLargeArc ? 1 : 0;
	const outerStart = polarToCartesian(
		centerX,
		centerY,
		outerRadius,
		startDegrees,
	);
	const outerEnd = polarToCartesian(centerX, centerY, outerRadius, endDegrees);

	const isDonut = innerRadius > 0;
	if (isDonut) {
		const innerStart = polarToCartesian(
			centerX,
			centerY,
			innerRadius,
			endDegrees,
		);
		const innerEnd = polarToCartesian(
			centerX,
			centerY,
			innerRadius,
			startDegrees,
		);
		return [
			`M ${outerStart.x} ${outerStart.y}`,
			`A ${outerRadius} ${outerRadius} 0 ${largeArcFlag} 1 ${outerEnd.x} ${outerEnd.y}`,
			`L ${innerStart.x} ${innerStart.y}`,
			`A ${innerRadius} ${innerRadius} 0 ${largeArcFlag} 0 ${innerEnd.x} ${innerEnd.y}`,
			"Z",
		].join(" ");
	}

	return [
		`M ${centerX} ${centerY}`,
		`L ${outerStart.x} ${outerStart.y}`,
		`A ${outerRadius} ${outerRadius} 0 ${largeArcFlag} 1 ${outerEnd.x} ${outerEnd.y}`,
		"Z",
	].join(" ");
};

export const formatCompactNumber = (value: number): string => {
	const isMillion = value >= 1_000_000;
	if (isMillion) {
		const formatted = (value / 1_000_000).toFixed(1);
		return `${formatted}M`;
	}

	const isThousand = value >= 1_000;
	if (isThousand) {
		const formatted = (value / 1_000).toFixed(1);
		return `${formatted}K`;
	}

	return value.toLocaleString();
};
