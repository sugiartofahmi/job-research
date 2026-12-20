export type TGridBox = {
	x: number;
	y: number;
	width: number;
	height: number;
};

export type TGridSelection = {
	isGrid: boolean;
	rows: number;
	cols: number;
	gridBox?: TGridBox;
	indices: number[];
	confidence: number;
	reason?: string;
};

export type TCaptchaGridSolveOptions = {
	instruction?: string;
	mimeType?: string;
	minTiles?: number;
	maxTiles?: number;
	maxGridDim?: number;
};

export type TCaptchaGridSolveResult = {
	selection: TGridSelection;
	rawText: string;
};

export const GRID_JSON_SCHEMA = {
	type: "object",
	properties: {
		isGrid: {
			type: "boolean",
			description:
				"True only when the image shows a captcha tile grid (e.g. hCaptcha / reCAPTCHA image grid).",
		},
		rows: {
			type: "integer",
			description:
				"Number of tile rows in the grid. Use 0 when isGrid is false.",
		},
		cols: {
			type: "integer",
			description:
				"Number of tile columns in the grid. Use 0 when isGrid is false.",
		},
		gridBox: {
			type: "object",
			description:
				"Bounding box of the tile area inside the screenshot, normalized 0..1. Omit or use full frame when unsure.",
			properties: {
				x: { type: "number" },
				y: { type: "number" },
				width: { type: "number" },
				height: { type: "number" },
			},
			required: ["x", "y", "width", "height"],
		},
		indices: {
			type: "array",
			description:
				"Zero-based row-major indices of tiles that match the instruction. Empty when none match.",
			items: { type: "integer" },
		},
		confidence: {
			type: "number",
			description: "Confidence for this answer between 0 and 1.",
		},
		reason: {
			type: "string",
			description: "Short justification of the tile choice.",
		},
	},
	required: ["isGrid", "rows", "cols", "indices", "confidence"],
} as const;

export const DEFAULT_MIN_TILES = 4;
export const DEFAULT_MAX_TILES = 16;
export const DEFAULT_MAX_GRID_DIM = 8;

const clampUnit = (value: number): number => {
	const isFiniteNumber = Number.isFinite(value);
	if (!isFiniteNumber) {
		return 0;
	}
	const isBelowZero = value < 0;
	if (isBelowZero) {
		return 0;
	}
	const isAboveOne = value > 1;
	if (isAboveOne) {
		return 1;
	}
	return value;
};

const normalizeGridBox = (rawInput: unknown): TGridBox | undefined => {
	const isObject = typeof rawInput === "object" && rawInput !== null;
	if (!isObject) {
		return undefined;
	}
	const candidate = rawInput as Record<string, unknown>;
	const numericKeys = ["x", "y", "width", "height"];
	const hasAllKeys = numericKeys.every(
		(key) => typeof candidate[key] === "number",
	);
	if (!hasAllKeys) {
		return undefined;
	}
	const normalizedX = clampUnit(candidate.x as number);
	const normalizedY = clampUnit(candidate.y as number);
	const width = clampUnit(candidate.width as number);
	const height = clampUnit(candidate.height as number);
	const hasPositiveArea = width > 0 && height > 0;
	if (!hasPositiveArea) {
		return undefined;
	}
	const isInsideFrame =
		normalizedX + width <= 1.0001 && normalizedY + height <= 1.0001;
	if (!isInsideFrame) {
		return undefined;
	}
	return { x: normalizedX, y: normalizedY, width: width, height: height };
};

export const buildGridInstruction = (
	options?: TCaptchaGridSolveOptions,
): string => {
	const customInstruction = options?.instruction;
	const selectionGoal =
		typeof customInstruction === "string" && customInstruction.length > 0
			? customInstruction
			: "the target objects";
	const instructionParts = [
		"You are solving a visual CAPTCHA that may or may not be a tile grid.",
		'1) Decide if the image is a captcha tile grid. If it is not, set "isGrid": false and "rows"/"cols" to 0.',
		"2) If it is a grid, report the number of rows and columns and the normalized bounding box of the tile area (gridBox 0..1).",
		`3) Select every tile that matches: ${selectionGoal}.`,
		'4) Report their zero-based row-major indices in "indices". If none match, return an empty array.',
		"Return JSON only.",
	];
	const instruction = instructionParts.join("\n");
	return instruction;
};

export const parseGridSelection = (
	rawPayload: unknown,
	options?: TCaptchaGridSolveOptions,
): TGridSelection | null => {
	const isObject = typeof rawPayload === "object" && rawPayload !== null;
	if (!isObject) {
		return null;
	}
	const candidate = rawPayload as Record<string, unknown>;
	const isGrid = candidate.isGrid === true;
	const rawRows = Number(candidate.rows);
	const rawColumns = Number(candidate.cols);
	const rawConfidence = Number(candidate.confidence);
	const confidence = Number.isFinite(rawConfidence)
		? clampUnit(rawConfidence)
		: 0;

	if (!isGrid) {
		return {
			isGrid: false,
			rows: 0,
			cols: 0,
			gridBox: undefined,
			indices: [],
			confidence: confidence,
			reason:
				typeof candidate.reason === "string" ? candidate.reason : undefined,
		};
	}

	const isValidDimensions =
		Number.isInteger(rawRows) && Number.isInteger(rawColumns);
	if (!isValidDimensions) {
		return null;
	}
	const rows = rawRows;
	const columns = rawColumns;
	const minTiles = options?.minTiles ?? DEFAULT_MIN_TILES;
	const maxTiles = options?.maxTiles ?? DEFAULT_MAX_TILES;
	const maxGridDimension = options?.maxGridDim ?? DEFAULT_MAX_GRID_DIM;
	const tileCount = rows * columns;
	const hasValidRows = rows >= 1 && rows <= maxGridDimension;
	const hasValidColumns = columns >= 1 && columns <= maxGridDimension;
	const hasValidTileCount = tileCount >= minTiles && tileCount <= maxTiles;
	const hasValidGridSize = hasValidRows && hasValidColumns;
	const hasSaneDimensions = hasValidGridSize && hasValidTileCount;
	if (!hasSaneDimensions) {
		return null;
	}

	const rawIndices = candidate.indices;
	const isIndexArray = Array.isArray(rawIndices);
	const sourceIndices = isIndexArray ? rawIndices : [];
	const seen = new Set<number>();
	const indices: number[] = [];
	for (const rawIndex of sourceIndices) {
		const numericIndex = Number(rawIndex);
		const isIntegerIndex = Number.isInteger(numericIndex);
		const isInBounds = numericIndex >= 0 && numericIndex < tileCount;
		const isNewIndex = !seen.has(numericIndex);
		const isValidIndex = isIntegerIndex && isInBounds;
		const isAcceptedIndex = isValidIndex && isNewIndex;
		if (isAcceptedIndex) {
			seen.add(numericIndex);
			indices.push(numericIndex);
		}
	}

	const gridBox = normalizeGridBox(candidate.gridBox);
	const reason =
		typeof candidate.reason === "string" ? candidate.reason : undefined;

	return {
		isGrid: true,
		rows: rows,
		cols: columns,
		gridBox: gridBox,
		indices: indices,
		confidence: confidence,
		reason: reason,
	};
};

export const resolveGridArea = (
	containerBox: TGridBox,
	gridBox?: TGridBox,
): TGridBox => {
	const isGridBoxMissing = !gridBox;
	if (isGridBoxMissing) {
		return {
			x: containerBox.x,
			y: containerBox.y,
			width: containerBox.width,
			height: containerBox.height,
		};
	}
	const areaX = containerBox.x + gridBox.x * containerBox.width;
	const areaY = containerBox.y + gridBox.y * containerBox.height;
	const areaWidth = gridBox.width * containerBox.width;
	const areaHeight = gridBox.height * containerBox.height;
	return { x: areaX, y: areaY, width: areaWidth, height: areaHeight };
};

export type TPoint = { x: number; y: number };

export const cellsFromIndices = (
	indices: number[],
	area: TGridBox,
	rows: number,
	columns: number,
): TPoint[] => {
	const isPositiveGrid = rows > 0 && columns > 0;
	if (!isPositiveGrid) {
		return [];
	}
	const tileWidth = area.width / columns;
	const tileHeight = area.height / rows;
	const points: TPoint[] = [];
	for (const index of indices) {
		const row = Math.floor(index / columns);
		const column = index % columns;
		const centerX = area.x + column * tileWidth + tileWidth / 2;
		const centerY = area.y + row * tileHeight + tileHeight / 2;
		points.push({ x: centerX, y: centerY });
	}
	return points;
};
