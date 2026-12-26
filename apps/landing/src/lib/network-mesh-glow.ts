import type { TMeshNode } from "./network-mesh-graph.ts";

const FULL_CIRCLE = Math.PI * 2;

export const drawNebulaBackdrop = (
	context: CanvasRenderingContext2D,
	centerX: number,
	centerY: number,
	width: number,
	height: number,
): void => {
	const nebulaRadius = width * 0.5;
	const nebulaGradient = context.createRadialGradient(
		centerX,
		centerY,
		0,
		centerX,
		centerY,
		nebulaRadius,
	);
	nebulaGradient.addColorStop(0, "rgba(88, 28, 135, 0.25)");
	nebulaGradient.addColorStop(0.3, "rgba(59, 7, 100, 0.12)");
	nebulaGradient.addColorStop(0.7, "rgba(18, 10, 35, 0.03)");
	nebulaGradient.addColorStop(1, "transparent");
	context.fillStyle = nebulaGradient;
	context.fillRect(0, 0, width, height);
};

export const drawNodesAndCore = (
	context: CanvasRenderingContext2D,
	nodes: readonly TMeshNode[],
	centerX: number,
	centerY: number,
	timeValue: number,
): void => {
	for (let nodeIndex = 0; nodeIndex < nodes.length; nodeIndex += 1) {
		const node = nodes[nodeIndex];
		const isMissingNode = !node;
		if (isMissingNode) {
			continue;
		}
		const nodePulse = Math.sin(timeValue * 1.5 + node.phase);
		const nodeAlpha = Math.max(0.3, node.alpha + nodePulse * 0.3);

		context.beginPath();
		context.arc(node.x, node.y, node.radius * 2.5, 0, FULL_CIRCLE);
		context.fillStyle = `rgba(168, 85, 247, ${nodeAlpha * 0.32})`;
		context.fill();

		context.beginPath();
		context.arc(node.x, node.y, node.radius, 0, FULL_CIRCLE);
		context.fillStyle = `rgba(243, 232, 255, ${nodeAlpha})`;
		context.fill();
	}

	const outerGlowRadius = 220 + Math.sin(timeValue * 1.5) * 20;
	const outerGlow = context.createRadialGradient(
		centerX,
		centerY,
		0,
		centerX,
		centerY,
		outerGlowRadius,
	);
	outerGlow.addColorStop(0, "rgba(168, 85, 247, 0.45)");
	outerGlow.addColorStop(0.35, "rgba(147, 51, 234, 0.22)");
	outerGlow.addColorStop(0.75, "rgba(88, 28, 135, 0.05)");
	outerGlow.addColorStop(1, "transparent");
	context.beginPath();
	context.arc(centerX, centerY, outerGlowRadius, 0, FULL_CIRCLE);
	context.fillStyle = outerGlow;
	context.fill();

	const innerGlowRadius = 90 + Math.sin(timeValue * 1.8) * 10;
	const innerGlow = context.createRadialGradient(
		centerX,
		centerY,
		0,
		centerX,
		centerY,
		innerGlowRadius,
	);
	innerGlow.addColorStop(0, "rgba(255, 255, 255, 0.98)");
	innerGlow.addColorStop(0.25, "rgba(233, 213, 255, 0.8)");
	innerGlow.addColorStop(0.65, "rgba(168, 85, 247, 0.45)");
	innerGlow.addColorStop(1, "transparent");
	context.beginPath();
	context.arc(centerX, centerY, innerGlowRadius, 0, FULL_CIRCLE);
	context.fillStyle = innerGlow;
	context.fill();

	const coreRadius = 8 + Math.sin(timeValue * 2.2) * 1.5;
	context.beginPath();
	context.arc(centerX, centerY, coreRadius, 0, FULL_CIRCLE);
	context.fillStyle = "#ffffff";
	context.shadowColor = "#e9d5ff";
	context.shadowBlur = 24;
	context.fill();
	context.shadowBlur = 0;
};
