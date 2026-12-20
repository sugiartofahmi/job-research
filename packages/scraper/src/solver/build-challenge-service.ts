import type {
	IChallengeDetector,
	IChallengeSolver,
	ISolverRegistry,
	TChallengeDefinition,
	TChallengeVendor,
	TSolverDependencies,
} from "../domain/index.ts";
import { DEFAULT_CHALLENGE_DEFINITIONS } from "./definitions.ts";
import {
	buildDetectionContext,
	createVendorDetects,
	isChallengeBlockedStatus,
} from "./vendor-detect.ts";

export { createVendorDetects };

export const createChallengeDetector = (
	definitions: TChallengeDefinition[] = DEFAULT_CHALLENGE_DEFINITIONS,
): IChallengeDetector => {
	const blockedDefinitions = definitions
		.filter((definition) => typeof definition.detectBlocked === "function")
		.sort(
			(leftDefinition, rightDefinition) =>
				leftDefinition.priority - rightDefinition.priority,
		);

	const activeDefinitions = definitions
		.filter((definition) => typeof definition.detectActive === "function")
		.sort((leftDefinition, rightDefinition) => {
			const leftOrder =
				leftDefinition.activePriority ?? leftDefinition.priority;
			const rightOrder =
				rightDefinition.activePriority ?? rightDefinition.priority;
			const orderDifference = leftOrder - rightOrder;
			return orderDifference;
		});

	const detect = (
		statusCode: number,
		html: string,
		headers?: Record<string, string>,
	): TChallengeVendor => {
		const context = buildDetectionContext(statusCode, html, headers);
		const isBlockedStatus = isChallengeBlockedStatus(statusCode);

		if (isBlockedStatus) {
			for (const definition of blockedDefinitions) {
				const detectBlocked = definition.detectBlocked;
				const hasDetectBlocked = typeof detectBlocked === "function";
				if (!hasDetectBlocked) {
					continue;
				}
				const isMatched = detectBlocked(context);
				if (isMatched) {
					return definition.vendor;
				}
			}
			return "none";
		}

		for (const definition of activeDefinitions) {
			const detectActive = definition.detectActive;
			const hasDetectActive = typeof detectActive === "function";
			if (!hasDetectActive) {
				continue;
			}
			const isMatched = detectActive(context);
			if (isMatched) {
				return definition.vendor;
			}
		}

		return "none";
	};

	return {
		detect: detect,
	};
};

export type TChallengeService = {
	detector: IChallengeDetector;
	solvers: ISolverRegistry;
};

export const buildChallengeService = (
	dependencies: TSolverDependencies,
	definitions: TChallengeDefinition[] = DEFAULT_CHALLENGE_DEFINITIONS,
): TChallengeService => {
	const detector = createChallengeDetector(definitions);
	const definitionByVendor = new Map<TChallengeVendor, TChallengeDefinition>();
	const solverCache = new Map<TChallengeVendor, IChallengeSolver>();

	for (const definition of definitions) {
		definitionByVendor.set(definition.vendor, definition);
	}

	const getSolver = (vendor: TChallengeVendor): IChallengeSolver => {
		const cachedSolver = solverCache.get(vendor);
		const hasCachedSolver = !!cachedSolver;
		if (hasCachedSolver) {
			return cachedSolver;
		}

		const matchedDefinition = definitionByVendor.get(vendor);
		const fallbackDefinition = definitionByVendor.get("generic");
		const targetDefinition = matchedDefinition ?? fallbackDefinition;
		const isMissingDefinition = !targetDefinition;
		if (isMissingDefinition) {
			const errorMessage = `No solver registered for vendor: ${vendor}`;
			throw new Error(errorMessage);
		}

		const cachedTargetSolver = solverCache.get(targetDefinition.vendor);
		const hasCachedTargetSolver = !!cachedTargetSolver;
		if (hasCachedTargetSolver) {
			return cachedTargetSolver;
		}

		const createdSolver = targetDefinition.createSolver(dependencies);
		solverCache.set(targetDefinition.vendor, createdSolver);
		return createdSolver;
	};

	const registerSolver = (solver: IChallengeSolver): void => {
		solverCache.set(solver.vendor, solver);
	};

	return {
		detector: detector,
		solvers: {
			get: getSolver,
			register: registerSolver,
		},
	};
};
