import { type TDetectionContext, matchAnyPattern } from "../../domain/index.ts";

export const SHAPE_PATTERNS = [
	/wt2\//i,
	/\/shape\//i,
	/window\._shape/i,
	/f5_cspm/i,
	/TS01[a-f0-9]{6}/i,
	/TS[a-f0-9]{8}/i,
	/shape_token/i,
	/shape security/i,
];

export const detectShapeBlocked = (context: TDetectionContext): boolean => {
	const shapePrefixHeader = context.normalizedHeaders["x-shape-"];
	const f5CspmHeader = context.normalizedHeaders.f5_cspm;
	const connectionHeader = context.normalizedHeaders["x-cnection"];
	const hasShapePrefixHeader = !!shapePrefixHeader;
	const hasF5CspmHeader = !!f5CspmHeader;
	const hasConnectionHeader = !!connectionHeader;
	const hasShapeHeader =
		hasShapePrefixHeader || hasF5CspmHeader || hasConnectionHeader;
	const hasShapePattern = matchAnyPattern(SHAPE_PATTERNS, context.html);
	return hasShapePattern || hasShapeHeader;
};
