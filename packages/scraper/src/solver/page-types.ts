export type TBoundingBox = {
	x: number;
	y: number;
	width: number;
	height: number;
};

export type TInteractableMouse = {
	move: (x: number, y: number, options?: { steps?: number }) => Promise<void>;
	click: (x: number, y: number) => Promise<void>;
	down: () => Promise<void>;
	up: () => Promise<void>;
};

export type TInteractableElement = {
	boundingBox: () => Promise<TBoundingBox | null>;
	click: () => Promise<void>;
	screenshot: () => Promise<Buffer>;
};

export type TInteractableLocator = {
	first: () => TInteractableLocator;
	count: () => Promise<number>;
	isVisible: () => Promise<boolean>;
	boundingBox: () => Promise<TBoundingBox | null>;
	click: () => Promise<void>;
	innerText: () => Promise<string>;
	screenshot: () => Promise<Buffer>;
};

export type TInteractableScope = {
	locator: (selector: string) => TInteractableLocator;
	isDetached?: () => boolean;
	url?: () => string;
	name?: () => string;
};

export type TInteractableFrame = TInteractableScope & {
	isDetached: () => boolean;
	url: () => string;
	name: () => string;
};

export type TInteractableCookie = {
	name: string;
	value: string;
};

export type TInteractableContext = {
	cookies: () => Promise<TInteractableCookie[]>;
};

export type TInteractablePage = TInteractableScope & {
	mouse: TInteractableMouse;
	waitForTimeout: (timeoutMs: number) => Promise<void>;
	waitForNavigation: (options?: {
		timeout?: number;
		waitUntil?: "load" | "domcontentloaded" | "networkidle" | "commit";
	}) => Promise<unknown>;
	goto: (
		url: string,
		options?: {
			timeout?: number;
			waitUntil?: "load" | "domcontentloaded" | "networkidle" | "commit";
		},
	) => Promise<unknown>;
	evaluate: <T>(pageFunction: () => T) => Promise<T>;
	context: () => TInteractableContext;
	url: () => string;
	content: () => Promise<string>;
	screenshot: () => Promise<Buffer>;
	$: (selector: string) => Promise<TInteractableElement | null>;
	frames?: () => TInteractableFrame[];
	frameLocator: (selector: string) => TInteractableScope;
};

export const asInteractablePage = (page: unknown): TInteractablePage | null => {
	const isObjectType = typeof page === "object";
	const isNonNull = page !== null;
	const isObject = isObjectType && isNonNull;
	if (!isObject) {
		return null;
	}
	const candidate = page as Partial<TInteractablePage>;
	const hasWaitForTimeout = typeof candidate.waitForTimeout === "function";
	const hasLocator = typeof candidate.locator === "function";
	const hasQuery = typeof candidate.$ === "function";
	const hasQueryOrLocator = hasLocator || hasQuery;
	const isInteractable = hasWaitForTimeout && hasQueryOrLocator;
	if (isInteractable) {
		return candidate as TInteractablePage;
	}
	return null;
};
