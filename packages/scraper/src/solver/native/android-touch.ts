export type TAndroidMotionEvent = {
	action: "DOWN" | "MOVE" | "UP";
	x: number;
	y: number;
	delayMs: number;
	shellCommand: string;
};

export type TAndroidTouchCurveOptions = {
	holdDurationMs?: number;
	intervalMs?: number;
	jitterRadius?: number;
	source?: "touchscreen" | "mouse";
};

export const generateAndroidTouchCurve = (
	startX: number,
	startY: number,
	options?: TAndroidTouchCurveOptions,
): TAndroidMotionEvent[] => {
	const holdMs = options?.holdDurationMs ?? 6000;
	const intervalMs = options?.intervalMs ?? 300;
	const radius = options?.jitterRadius ?? 4;
	const inputSource = options?.source ?? "touchscreen";
	const events: TAndroidMotionEvent[] = [];

	const downCommand = `input ${inputSource} motionevent DOWN ${startX} ${startY}`;
	events.push({
		action: "DOWN",
		x: startX,
		y: startY,
		delayMs: 0,
		shellCommand: downCommand,
	});

	let elapsed = 0;
	let currentX = startX;
	let currentY = startY;

	while (elapsed < holdMs) {
		const rawRandomX = Math.random() - 0.5;
		const randomOffsetX = rawRandomX * 2 * radius;
		const rawRandomY = Math.random() - 0.5;
		const randomOffsetY = rawRandomY * 2 * radius;
		const roundedOffsetX = Math.round(randomOffsetX);
		const roundedOffsetY = Math.round(randomOffsetY);
		currentX = startX + roundedOffsetX;
		currentY = startY + roundedOffsetY;
		const rawDelayJitter = Math.random() * 50;
		const randomDelayJitter = Math.floor(rawDelayJitter) - 25;
		const rawStepDelay = intervalMs + randomDelayJitter;
		const stepDelay = Math.max(50, rawStepDelay);
		const moveCommand = `input ${inputSource} motionevent MOVE ${currentX} ${currentY}`;
		events.push({
			action: "MOVE",
			x: currentX,
			y: currentY,
			delayMs: stepDelay,
			shellCommand: moveCommand,
		});
		elapsed = elapsed + stepDelay;
	}

	const upCommand = `input ${inputSource} motionevent UP ${currentX} ${currentY}`;
	events.push({
		action: "UP",
		x: currentX,
		y: currentY,
		delayMs: 100,
		shellCommand: upCommand,
	});

	return events;
};

export const executeAndroidBiometricHold = async (
	adbExecutor: (command: string) => Promise<unknown>,
	targetX: number,
	targetY: number,
	options?: TAndroidTouchCurveOptions,
): Promise<boolean> => {
	const events = generateAndroidTouchCurve(targetX, targetY, options);
	for (const touchEvent of events) {
		const hasDelay = touchEvent.delayMs > 0;
		if (hasDelay) {
			const delay = touchEvent.delayMs;
			await new Promise((resolve) => setTimeout(resolve, delay));
		}
		const shellCommand = touchEvent.shellCommand;
		await adbExecutor(shellCommand);
	}
	return true;
};
