import type {
	TBranchPulse,
	TMeshBranch,
	TMeshNode,
} from "./network-mesh-graph.ts";

const FULL_CIRCLE = Math.PI * 2;
const CROSS_MESH_DISTANCE = 160;

export const drawBranchesAndLinks = (
	context: CanvasRenderingContext2D,
	branches: readonly TMeshBranch[],
	nodes: readonly TMeshNode[],
): void => {
	for (let branchIndex = 0; branchIndex < branches.length; branchIndex += 1) {
		const branch = branches[branchIndex];
		const isMissingBranch = !branch;
		if (isMissingBranch) {
			continue;
		}
		context.beginPath();
		context.moveTo(branch.startX, branch.startY);
		context.quadraticCurveTo(
			branch.controlX,
			branch.controlY,
			branch.endX,
			branch.endY,
		);
		context.strokeStyle = `rgba(192, 132, 252, ${branch.alpha})`;
		context.lineWidth = branch.width;
		context.stroke();
	}

	for (let nodeIndex = 0; nodeIndex < nodes.length; nodeIndex += 1) {
		const currentNode = nodes[nodeIndex];
		const isMissingCurrent = !currentNode;
		if (isMissingCurrent) {
			continue;
		}
		for (
			let otherIndex = nodeIndex + 1;
			otherIndex < nodes.length;
			otherIndex += 1
		) {
			const otherNode = nodes[otherIndex];
			const isMissingOther = !otherNode;
			if (isMissingOther) {
				continue;
			}
			const deltaX = currentNode.x - otherNode.x;
			const deltaY = currentNode.y - otherNode.y;
			const distance = Math.hypot(deltaX, deltaY);
			const isCloseEnough = distance < CROSS_MESH_DISTANCE;
			if (isCloseEnough) {
				const meshAlpha = (1 - distance / CROSS_MESH_DISTANCE) * 0.22;
				context.beginPath();
				context.moveTo(currentNode.x, currentNode.y);
				context.lineTo(otherNode.x, otherNode.y);
				context.strokeStyle = `rgba(168, 85, 247, ${meshAlpha})`;
				context.lineWidth = 0.8;
				context.stroke();
			}
		}
	}
};

export const drawPulses = (
	context: CanvasRenderingContext2D,
	pulses: TBranchPulse[],
	branches: readonly TMeshBranch[],
	isAnimated: boolean,
): void => {
	for (let pulseIndex = 0; pulseIndex < pulses.length; pulseIndex += 1) {
		const pulse = pulses[pulseIndex];
		const isMissingPulse = !pulse;
		if (isMissingPulse) {
			continue;
		}
		if (isAnimated) {
			pulse.progress += pulse.speed;
		}
		const isComplete = pulse.progress > 1;
		if (isComplete) {
			pulse.progress = 0;
			const nextRandomIndex = Math.random() * branches.length;
			pulse.branchIndex = Math.floor(nextRandomIndex);
		}
		const branch = branches[pulse.branchIndex];
		const hasBranch = !!branch;
		if (hasBranch) {
			const progress = pulse.progress;
			const remaining = 1 - progress;
			const pulseX =
				remaining * remaining * branch.startX +
				2 * remaining * progress * branch.controlX +
				progress * progress * branch.endX;
			const pulseY =
				remaining * remaining * branch.startY +
				2 * remaining * progress * branch.controlY +
				progress * progress * branch.endY;
			const centerDistance = Math.abs(progress - 0.5);
			const pulseAlpha = (1 - centerDistance * 1.6) * 0.95;

			context.beginPath();
			context.arc(pulseX, pulseY, pulse.size, 0, FULL_CIRCLE);
			context.fillStyle = `rgba(243, 232, 255, ${pulseAlpha})`;
			context.shadowColor = "#c084fc";
			context.shadowBlur = 10;
			context.fill();
			context.shadowBlur = 0;
		}
	}
};
