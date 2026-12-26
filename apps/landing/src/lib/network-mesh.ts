import { drawBranchesAndLinks, drawPulses } from "./network-mesh-draw.ts";
import { drawNebulaBackdrop, drawNodesAndCore } from "./network-mesh-glow.ts";
import { buildMeshNetwork, createBranchPulses } from "./network-mesh-graph.ts";

const TIME_STEP = 0.016;

export const mountNetworkMesh = (): void => {
	const canvas = document.querySelector<HTMLCanvasElement>(
		"[data-network-mesh]",
	);
	const isCanvasMissing = !canvas;
	if (isCanvasMissing) {
		return;
	}
	const context = canvas.getContext("2d");
	const isContextMissing = !context;
	if (isContextMissing) {
		return;
	}

	let width = canvas.offsetWidth * 2;
	let height = canvas.offsetHeight * 2;
	canvas.width = width;
	canvas.height = height;

	const branchPulses = createBranchPulses();
	const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
	let timeValue = 0;
	let animationFrameId = 0;

	const renderFrame = (isAnimated: boolean): void => {
		if (isAnimated) {
			timeValue += TIME_STEP;
		}
		context.clearRect(0, 0, width, height);
		const centerX = width * 0.65;
		const centerY = height * 0.48;
		const network = buildMeshNetwork(
			centerX,
			centerY,
			width,
			height,
			timeValue,
		);
		drawNebulaBackdrop(context, centerX, centerY, width, height);
		drawBranchesAndLinks(context, network.branches, network.nodes);
		drawPulses(context, branchPulses, network.branches, isAnimated);
		drawNodesAndCore(context, network.nodes, centerX, centerY, timeValue);
	};

	const tick = (): void => {
		const isReducedMotion = motionQuery.matches;
		if (isReducedMotion) {
			renderFrame(false);
			return;
		}
		renderFrame(true);
		animationFrameId = window.requestAnimationFrame(tick);
	};

	const handleResize = (): void => {
		width = canvas.offsetWidth * 2;
		height = canvas.offsetHeight * 2;
		canvas.width = width;
		canvas.height = height;
		const isReducedMotion = motionQuery.matches;
		if (isReducedMotion) {
			renderFrame(false);
		}
	};

	const handleMotionChange = (): void => {
		window.cancelAnimationFrame(animationFrameId);
		tick();
	};

	window.addEventListener("resize", handleResize);
	motionQuery.addEventListener("change", handleMotionChange);
	tick();
};
