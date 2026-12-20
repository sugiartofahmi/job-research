import type { TChallengeDefinition } from "../domain/index.ts";
import { detectAkamaiActive, detectAkamaiBlocked } from "./akamai/detect.ts";
import { createAkamaiSolver } from "./akamai/solver.ts";
import { detectAlibabaBlocked } from "./alibaba/detect.ts";
import { createAlibabaSolver } from "./alibaba/solver.ts";
import { detectArkoseActive, detectArkoseBlocked } from "./arkose/detect.ts";
import { createArkoseSolver } from "./arkose/solver.ts";
import { detectAwsWafActive, detectAwsWafBlocked } from "./awswaf/detect.ts";
import { createAwsWafSolver } from "./awswaf/solver.ts";
import {
	detectBdturingActive,
	detectBdturingBlocked,
} from "./bdturing/detect.ts";
import { createBdturingSolver } from "./bdturing/solver.ts";
import { detectCaptchaActive, detectCaptchaBlocked } from "./captcha/detect.ts";
import { createCaptchaSolver } from "./captcha/solver.ts";
import {
	detectCloudflareActive,
	detectCloudflareBlocked,
} from "./cloudflare/detect.ts";
import { createCloudflareSolver } from "./cloudflare/solver.ts";
import {
	detectDatadomeActive,
	detectDatadomeBlocked,
} from "./datadome/detect.ts";
import { createDatadomeSolver } from "./datadome/solver.ts";
import { detectF5asmBlocked } from "./f5asm/detect.ts";
import { createF5asmSolver } from "./f5asm/solver.ts";
import { detectGeetestActive, detectGeetestBlocked } from "./geetest/detect.ts";
import { createGeetestSolver } from "./geetest/solver.ts";
import { detectImpervaBlocked } from "./imperva/detect.ts";
import { createImpervaSolver } from "./imperva/solver.ts";
import { detectKasadaActive, detectKasadaBlocked } from "./kasada/detect.ts";
import { createKasadaSolver } from "./kasada/solver.ts";
import { detectNativeActive, detectNativeBlocked } from "./native/detect.ts";
import { createNativeSolver } from "./native/solver.ts";
import {
	detectPerimeterxActive,
	detectPerimeterxBlocked,
} from "./perimeterx/detect.ts";
import { createPerimeterxSolver } from "./perimeterx/solver.ts";
import { detectRadwareBlocked } from "./radware/detect.ts";
import { createRadwareSolver } from "./radware/solver.ts";
import { detectShapeBlocked } from "./shape/detect.ts";
import { createShapeSolver } from "./shape/solver.ts";
import { detectSignalSciencesBlocked } from "./signalsciences/detect.ts";
import { createSignalSciencesSolver } from "./signalsciences/solver.ts";
import { detectSucuriBlocked } from "./sucuri/detect.ts";
import { createSucuriSolver } from "./sucuri/solver.ts";
import { detectTencentBlocked } from "./tencent/detect.ts";
import { createTencentSolver } from "./tencent/solver.ts";
import {
	detectTurnstileActive,
	detectTurnstileBlocked,
} from "./turnstile/detect.ts";
import { createTurnstileSolver } from "./turnstile/solver.ts";

export const DEFAULT_CHALLENGE_DEFINITIONS: TChallengeDefinition[] = [
	{
		vendor: "perimeterx",
		priority: 10,
		activePriority: 20,
		detectBlocked: detectPerimeterxBlocked,
		detectActive: detectPerimeterxActive,
		createSolver: createPerimeterxSolver,
	},
	{
		vendor: "turnstile",
		priority: 20,
		activePriority: 30,
		detectBlocked: detectTurnstileBlocked,
		detectActive: detectTurnstileActive,
		createSolver: createTurnstileSolver,
	},
	{
		vendor: "cloudflare",
		priority: 30,
		activePriority: 40,
		detectBlocked: detectCloudflareBlocked,
		detectActive: detectCloudflareActive,
		createSolver: createCloudflareSolver,
	},
	{
		vendor: "datadome",
		priority: 40,
		activePriority: 90,
		detectBlocked: detectDatadomeBlocked,
		detectActive: detectDatadomeActive,
		createSolver: createDatadomeSolver,
	},
	{
		vendor: "kasada",
		priority: 50,
		activePriority: 110,
		detectBlocked: detectKasadaBlocked,
		detectActive: detectKasadaActive,
		createSolver: createKasadaSolver,
	},
	{
		vendor: "awswaf",
		priority: 60,
		activePriority: 100,
		detectBlocked: detectAwsWafBlocked,
		detectActive: detectAwsWafActive,
		createSolver: createAwsWafSolver,
	},
	{
		vendor: "imperva",
		priority: 70,
		detectBlocked: detectImpervaBlocked,
		createSolver: createImpervaSolver,
	},
	{
		vendor: "akamai",
		priority: 80,
		activePriority: 80,
		detectBlocked: detectAkamaiBlocked,
		detectActive: detectAkamaiActive,
		createSolver: createAkamaiSolver,
	},
	{
		vendor: "shape",
		priority: 90,
		detectBlocked: detectShapeBlocked,
		createSolver: createShapeSolver,
	},
	{
		vendor: "geetest",
		priority: 100,
		activePriority: 50,
		detectBlocked: detectGeetestBlocked,
		detectActive: detectGeetestActive,
		createSolver: createGeetestSolver,
	},
	{
		vendor: "arkose",
		priority: 110,
		activePriority: 60,
		detectBlocked: detectArkoseBlocked,
		detectActive: detectArkoseActive,
		createSolver: createArkoseSolver,
	},
	{
		vendor: "bdturing",
		priority: 120,
		activePriority: 70,
		detectBlocked: detectBdturingBlocked,
		detectActive: detectBdturingActive,
		createSolver: createBdturingSolver,
	},
	{
		vendor: "signalsciences",
		priority: 130,
		detectBlocked: detectSignalSciencesBlocked,
		createSolver: createSignalSciencesSolver,
	},
	{
		vendor: "radware",
		priority: 140,
		detectBlocked: detectRadwareBlocked,
		createSolver: createRadwareSolver,
	},
	{
		vendor: "sucuri",
		priority: 150,
		detectBlocked: detectSucuriBlocked,
		createSolver: createSucuriSolver,
	},
	{
		vendor: "f5asm",
		priority: 160,
		detectBlocked: detectF5asmBlocked,
		createSolver: createF5asmSolver,
	},
	{
		vendor: "tencent",
		priority: 170,
		detectBlocked: detectTencentBlocked,
		createSolver: createTencentSolver,
	},
	{
		vendor: "alibaba",
		priority: 180,
		detectBlocked: detectAlibabaBlocked,
		createSolver: createAlibabaSolver,
	},
	{
		vendor: "captcha",
		priority: 210,
		activePriority: 10,
		detectBlocked: detectCaptchaBlocked,
		detectActive: detectCaptchaActive,
		createSolver: createCaptchaSolver,
	},
	{
		vendor: "generic",
		priority: 999,
		activePriority: 5,
		detectBlocked: detectNativeBlocked,
		detectActive: detectNativeActive,
		createSolver: createNativeSolver,
	},
];
