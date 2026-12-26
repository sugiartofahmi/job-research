import type { JSX } from "@solidjs/web";
import { type Component, onSettled } from "solid-js";

type TMeshBranch = {
	startX: number;
	startY: number;
	cpX: number;
	cpY: number;
	endX: number;
	endY: number;
	alpha: number;
};

type TMeshNode = {
	x: number;
	y: number;
	radius: number;
	alpha: number;
};

type TWebPulse = {
	branchIndex: number;
	progress: number;
	speed: number;
};

type TBranchSpec = {
	angle: number;
	lengthFactor: number;
	curvature: number;
};

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

const BRANCH_SPECS: readonly TBranchSpec[] = [
	{ angle: -2.8, lengthFactor: 0.38, curvature: 0.12 },
	{ angle: -2.1, lengthFactor: 0.42, curvature: -0.15 },
	{ angle: -1.5, lengthFactor: 0.46, curvature: 0.1 },
	{ angle: -0.8, lengthFactor: 0.4, curvature: -0.18 },
	{ angle: -0.1, lengthFactor: 0.36, curvature: 0.14 },
	{ angle: 0.6, lengthFactor: 0.38, curvature: -0.12 },
	{ angle: 1.3, lengthFactor: 0.44, curvature: 0.16 },
	{ angle: 2.0, lengthFactor: 0.4, curvature: -0.14 },
];

const prefersReducedMotion = (): boolean => {
	const mediaQuery = globalThis.matchMedia?.(REDUCED_MOTION_QUERY);
	return mediaQuery?.matches ?? false;
};

export const NexusMeshBg: Component = (): JSX.Element => {
	let canvasElement: HTMLCanvasElement | undefined;

	onSettled((): (() => void) | undefined => {
		const canvas = canvasElement;
		const hasCanvas = !!canvas;
		if (!hasCanvas) return undefined;

		const canvasContext = canvas.getContext("2d");
		const hasContext = !!canvasContext;
		if (!hasContext) return undefined;

		const isReducedMotion = prefersReducedMotion();
		let animationFrameId = 0;
		let hasScheduledFrame = false;
		let width = window.innerWidth;
		let height = window.innerHeight;
		let time = 0;

		const pulses: TWebPulse[] = [];
		for (let pulseIndex = 0; pulseIndex < 6; pulseIndex++) {
			const initProgress = Math.random();
			const initSpeed = 0.003 + Math.random() * 0.004;
			pulses.push({
				branchIndex: pulseIndex % BRANCH_SPECS.length,
				progress: initProgress,
				speed: initSpeed,
			});
		}

		const drawFrame = (): void => {
			canvasContext.clearRect(0, 0, width, height);

			const centerX = width * 0.68;
			const centerY = height * 0.48;
			const diagonal = Math.hypot(width, height);

			const branches: TMeshBranch[] = [];
			const nodes: TMeshNode[] = [];

			for (let specIndex = 0; specIndex < BRANCH_SPECS.length; specIndex++) {
				const spec = BRANCH_SPECS[specIndex];
				const hasSpec = !!spec;
				if (!hasSpec) continue;

				const wave = isReducedMotion
					? 0
					: Math.sin(time * 1.2 + specIndex * 0.8) * 0.04;
				const currentAngle = spec.angle + wave;
				const currentLength = spec.lengthFactor * diagonal * 0.45;
				const controlDistance = currentLength * 0.48;
				const controlAngle = currentAngle + spec.curvature;

				const cosControl = Math.cos(controlAngle);
				const sinControl = Math.sin(controlAngle);
				const cosCurrent = Math.cos(currentAngle);
				const sinCurrent = Math.sin(currentAngle);

				const cpX = centerX + cosControl * controlDistance;
				const cpY = centerY + sinControl * controlDistance;
				const endX = centerX + cosCurrent * currentLength;
				const endY = centerY + sinCurrent * currentLength;

				branches.push({
					startX: centerX,
					startY: centerY,
					cpX,
					cpY,
					endX,
					endY,
					alpha: 0.16,
				});

				nodes.push({
					x: endX,
					y: endY,
					radius: 2,
					alpha: 0.35,
				});
			}

			for (let branchIndex = 0; branchIndex < branches.length; branchIndex++) {
				const branch = branches[branchIndex];
				const hasBranch = !!branch;
				if (!hasBranch) continue;
				canvasContext.beginPath();
				canvasContext.moveTo(branch.startX, branch.startY);
				canvasContext.quadraticCurveTo(
					branch.cpX,
					branch.cpY,
					branch.endX,
					branch.endY,
				);
				canvasContext.strokeStyle = `rgba(168, 85, 247, ${branch.alpha})`;
				canvasContext.lineWidth = 0.9;
				canvasContext.stroke();
			}

			for (let outerIndex = 0; outerIndex < nodes.length; outerIndex++) {
				const nodeA = nodes[outerIndex];
				const hasNodeA = !!nodeA;
				if (!hasNodeA) continue;
				for (
					let innerIndex = outerIndex + 1;
					innerIndex < nodes.length;
					innerIndex++
				) {
					const nodeB = nodes[innerIndex];
					const hasNodeB = !!nodeB;
					if (!hasNodeB) continue;
					const deltaX = nodeA.x - nodeB.x;
					const deltaY = nodeA.y - nodeB.y;
					const distance = Math.hypot(deltaX, deltaY);
					const isWithinRange = distance < 180;
					if (isWithinRange) {
						const crossAlpha = (1 - distance / 180) * 0.1;
						canvasContext.beginPath();
						canvasContext.moveTo(nodeA.x, nodeA.y);
						canvasContext.lineTo(nodeB.x, nodeB.y);
						canvasContext.strokeStyle = `rgba(192, 132, 252, ${crossAlpha})`;
						canvasContext.lineWidth = 0.6;
						canvasContext.stroke();
					}
				}
			}

			if (!isReducedMotion) {
				for (let pulseIndex = 0; pulseIndex < pulses.length; pulseIndex++) {
					const pulse = pulses[pulseIndex];
					const hasPulse = !!pulse;
					if (!hasPulse) continue;
					pulse.progress += pulse.speed;
					const isCycleComplete = pulse.progress > 1;
					if (isCycleComplete) {
						pulse.progress = 0;
						const randomBranch = Math.random() * branches.length;
						const randomIndex = Math.floor(randomBranch);
						pulse.branchIndex = randomIndex;
					}

					const branch = branches[pulse.branchIndex];
					const hasBranch = !!branch;
					if (hasBranch) {
						const progress = pulse.progress;
						const inverse = 1 - progress;
						const pulseX =
							inverse * inverse * branch.startX +
							2 * inverse * progress * branch.cpX +
							progress * progress * branch.endX;
						const pulseY =
							inverse * inverse * branch.startY +
							2 * inverse * progress * branch.cpY +
							progress * progress * branch.endY;
						const distanceFromCenter = Math.abs(progress - 0.5);
						const rawAlpha = (1 - distanceFromCenter * 1.8) * 0.5;
						const clampedAlpha = Math.max(0, rawAlpha);

						canvasContext.beginPath();
						canvasContext.arc(pulseX, pulseY, 1.5, 0, Math.PI * 2);
						canvasContext.fillStyle = `rgba(233, 213, 255, ${clampedAlpha})`;
						canvasContext.fill();
					}
				}
			}

			for (let nodeIndex = 0; nodeIndex < nodes.length; nodeIndex++) {
				const node = nodes[nodeIndex];
				const hasNode = !!node;
				if (!hasNode) continue;
				canvasContext.beginPath();
				canvasContext.arc(node.x, node.y, node.radius, 0, Math.PI * 2);
				canvasContext.fillStyle = `rgba(216, 180, 254, ${node.alpha})`;
				canvasContext.fill();
			}

			canvasContext.beginPath();
			canvasContext.arc(centerX, centerY, 2.5, 0, Math.PI * 2);
			canvasContext.fillStyle = "rgba(255, 255, 255, 0.45)";
			canvasContext.fill();
		};

		const handleResize = (): void => {
			const devicePixelRatio = window.devicePixelRatio || 1;
			width = window.innerWidth;
			height = window.innerHeight;
			canvas.width = width * devicePixelRatio;
			canvas.height = height * devicePixelRatio;
			canvasContext.setTransform(
				devicePixelRatio,
				0,
				0,
				devicePixelRatio,
				0,
				0,
			);
			if (isReducedMotion) {
				drawFrame();
			}
		};

		handleResize();
		window.addEventListener("resize", handleResize);

		const renderLoop = (): void => {
			time += 0.012;
			drawFrame();
			hasScheduledFrame = true;
			animationFrameId = requestAnimationFrame(renderLoop);
		};

		if (isReducedMotion) {
			drawFrame();
		} else {
			renderLoop();
		}

		return (): void => {
			window.removeEventListener("resize", handleResize);
			if (hasScheduledFrame) {
				cancelAnimationFrame(animationFrameId);
			}
		};
	});

	return (
		<div class="pointer-events-none absolute inset-0 z-0 h-full w-full">
			<canvas
				ref={(element): void => {
					canvasElement = element;
				}}
				class="h-full w-full opacity-35"
			/>
		</div>
	);
};
