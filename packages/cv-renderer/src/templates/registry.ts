import {
	CV_TEMPLATE_KEY,
	type TCvContent,
	type TCvTemplateKey,
} from "@app/schemas";
import { CV_RENDERER_ERROR_CODE } from "../constants.ts";
import { CvRendererError } from "../errors.ts";
import { renderGeneralAtsTex } from "./general-ats.ts";

export type TCvTexRenderer = (content: TCvContent) => string;

const TEMPLATE_RENDERERS: Readonly<Record<TCvTemplateKey, TCvTexRenderer>> = {
	[CV_TEMPLATE_KEY.GENERAL_ATS]: renderGeneralAtsTex,
};

export const renderCvTex = (
	templateKey: TCvTemplateKey,
	content: TCvContent,
): string => {
	const renderer = TEMPLATE_RENDERERS[templateKey];
	const isMissingRenderer = !renderer;
	if (isMissingRenderer) {
		throw new CvRendererError(
			CV_RENDERER_ERROR_CODE.TEMPLATE_NOT_FOUND,
			`Unknown CV template: ${templateKey}`,
		);
	}

	return renderer(content);
};
