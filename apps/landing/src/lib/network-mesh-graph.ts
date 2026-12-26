export type TTrunkSpec = {
	readonly angle: number;
	readonly length: number;
	readonly curvature: number;
};

export type TMeshBranch = {
	readonly startX: number;
	readonly startY: number;
	readonly controlX: number;
	readonly controlY: number;
	readonly endX: number;
	readonly endY: number;
	readonly width: number;
	readonly alpha: number;
};

export type TMeshNode = {
	readonly x: number;
	readonly y: number;
	readonly radius: number;
	readonly alpha: number;
	readonly phase: number;
};

export type TBranchPulse = {
	branchIndex: number;
	progress: number;
	readonly speed: number;
	readonly size: number;
};

export type TMeshNetwork = {
	readonly branches: readonly TMeshBranch[];
	readonly nodes: readonly TMeshNode[];
};

const PULSE_COUNT = 22;
const BRANCH_COUNT = 32;

export const createTrunkSpecs = (
	width: number,
	height: number,
): readonly TTrunkSpec[] => [
	{ angle: -2.95, length: width * 0.35, curvature: 0.15 },
	{
		angle: -2.6,
		length: Math.hypot(width * 0.32, height * 0.35),
		curvature: -0.18,
	},
	{
		angle: -2.25,
		length: Math.hypot(width * 0.28, height * 0.42),
		curvature: 0.22,
	},
	{ angle: -1.85, length: height * 0.46, curvature: -0.16 },
	{ angle: -1.52, length: height * 0.48, curvature: 0.14 },
	{
		angle: -1.18,
		length: Math.hypot(width * 0.25, height * 0.44),
		curvature: -0.22,
	},
	{
		angle: -0.8,
		length: Math.hypot(width * 0.32, height * 0.38),
		curvature: 0.25,
	},
	{ angle: -0.42, length: width * 0.34, curvature: -0.18 },
	{ angle: -0.05, length: width * 0.34, curvature: 0.2 },
	{ angle: 0.32, length: width * 0.33, curvature: -0.16 },
	{
		angle: 0.7,
		length: Math.hypot(width * 0.32, height * 0.38),
		curvature: 0.24,
	},
	{
		angle: 1.1,
		length: Math.hypot(width * 0.25, height * 0.45),
		curvature: -0.2,
	},
	{ angle: 1.48, length: height * 0.48, curvature: 0.18 },
	{ angle: 1.82, length: height * 0.46, curvature: -0.15 },
	{
		angle: 2.18,
		length: Math.hypot(width * 0.26, height * 0.4),
		curvature: 0.2,
	},
	{
		angle: 2.55,
		length: Math.hypot(width * 0.3, height * 0.34),
		curvature: -0.18,
	},
];

export const buildMeshNetwork = (
	centerX: number,
	centerY: number,
	width: number,
	height: number,
	timeValue: number,
): TMeshNetwork => {
	const branches: TMeshBranch[] = [];
	const nodes: TMeshNode[] = [];
	const specs = createTrunkSpecs(width, height);

	for (let trunkIndex = 0; trunkIndex < specs.length; trunkIndex += 1) {
		const spec = specs[trunkIndex];
		const isMissingSpec = !spec;
		if (isMissingSpec) {
			continue;
		}
		const angleWave = Math.sin(timeValue * 1.6 + trunkIndex * 0.9) * 0.08;
		const currentAngle = spec.angle + angleWave;
		const curvatureWave = Math.cos(timeValue * 1.4 + trunkIndex * 0.7) * 0.09;
		const currentCurvature = spec.curvature + curvatureWave;
		const controlDistance = spec.length * 0.45;
		const controlAngle = currentAngle + currentCurvature;
		const controlX = centerX + Math.cos(controlAngle) * controlDistance;
		const controlY = centerY + Math.sin(controlAngle) * controlDistance;
		const endX = centerX + Math.cos(currentAngle) * spec.length;
		const endY = centerY + Math.sin(currentAngle) * spec.length;

		branches.push({
			startX: centerX,
			startY: centerY,
			controlX,
			controlY,
			endX,
			endY,
			width: 1.6,
			alpha: 0.42,
		});
		nodes.push({
			x: endX,
			y: endY,
			radius: 3.2,
			alpha: 0.85,
			phase: trunkIndex,
		});

		const forkWave = Math.sin(timeValue * 1.8 + trunkIndex) * 0.09;
		const isEvenTrunk = trunkIndex % 2 === 0;
		const forkOffset = isEvenTrunk ? 0.32 : -0.32;
		const forkAngle = currentAngle + forkOffset + forkWave;
		const forkLength = spec.length * 0.55;
		const forkEndX = endX + Math.cos(forkAngle) * forkLength;
		const forkEndY = endY + Math.sin(forkAngle) * forkLength;
		const forkControlX = endX + Math.cos(forkAngle + 0.1) * (forkLength * 0.5);
		const forkControlY = endY + Math.sin(forkAngle + 0.1) * (forkLength * 0.5);

		branches.push({
			startX: endX,
			startY: endY,
			controlX: forkControlX,
			controlY: forkControlY,
			endX: forkEndX,
			endY: forkEndY,
			width: 1.1,
			alpha: 0.28,
		});
		nodes.push({
			x: forkEndX,
			y: forkEndY,
			radius: 2.2,
			alpha: 0.7,
			phase: trunkIndex + 10,
		});
	}

	return { branches, nodes };
};

export const createBranchPulses = (): TBranchPulse[] => {
	const pulses: TBranchPulse[] = [];
	for (let pulseIndex = 0; pulseIndex < PULSE_COUNT; pulseIndex += 1) {
		const progress = Math.random();
		const speed = 0.004 + Math.random() * 0.007;
		pulses.push({
			branchIndex: pulseIndex % BRANCH_COUNT,
			progress,
			speed,
			size: 2.5,
		});
	}
	return pulses;
};
