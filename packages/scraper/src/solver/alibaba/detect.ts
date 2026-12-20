import { type TDetectionContext, matchAnyPattern } from "../../domain/index.ts";

export const ALIBABA_PATTERNS = [
	/aliyun_waf/i,
	/nocaptcha/i,
	/nc\.js/i,
	/umidToken/i,
	/alicloud/i,
];

export const detectAlibabaBlocked = (context: TDetectionContext): boolean => {
	const alibabaCloudWafHeader = context.normalizedHeaders["x-alicloud-waf"];
	const hasAlibabaCloudWafHeader = !!alibabaCloudWafHeader;
	const aliyunPrefixHeader = context.normalizedHeaders["x-aliyun-"];
	const hasAliyunPrefixHeader = !!aliyunPrefixHeader;
	const hasAlibabaHeader = hasAlibabaCloudWafHeader || hasAliyunPrefixHeader;
	const hasAlibabaPattern = matchAnyPattern(ALIBABA_PATTERNS, context.html);
	const isBlocked = hasAlibabaPattern || hasAlibabaHeader;
	return isBlocked;
};
