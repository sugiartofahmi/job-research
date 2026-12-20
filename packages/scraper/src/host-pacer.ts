import { ABORT_EVENT_NAME, SCRAPER_ERROR_CODE } from "./constants.ts";
import type { THostPacingConfig } from "./domain/index.ts";
import { ScraperError } from "./errors.ts";

export type IHostPacer = {
	acquire: (hostname: string, signal?: AbortSignal) => Promise<() => void>;
};

type THostWaiter = {
	resolve: () => void;
	reject: (reason: unknown) => void;
	cleanupAbort: () => void;
	hostname: string;
	signal?: AbortSignal;
};

type THostState = {
	activeCount: number;
	lastReleaseOrStartMs: number;
	waiters: THostWaiter[];
};

const createAbortedError = (hostname: string): ScraperError => {
	return new ScraperError(
		SCRAPER_ERROR_CODE.ABORTED,
		`Host pacer aborted for ${hostname}`,
	);
};

const normalizePositiveInteger = (rawValue: number | undefined): number => {
	const isNumber = typeof rawValue === "number";
	if (isNumber) {
		const isFiniteNumber = Number.isFinite(rawValue);
		const isPositive = rawValue > 0;
		const isValid = isFiniteNumber && isPositive;
		if (isValid) {
			const floored = Math.floor(rawValue);
			return floored;
		}
	}
	return 0;
};

const normalizePositiveNumber = (rawValue: number | undefined): number => {
	const isNumber = typeof rawValue === "number";
	if (isNumber) {
		const isFiniteNumber = Number.isFinite(rawValue);
		const isPositive = rawValue > 0;
		const isValid = isFiniteNumber && isPositive;
		if (isValid) {
			return rawValue;
		}
	}
	return 0;
};

const computeRandomJitter = (maxJitterMs: number): number => {
	const hasJitter = maxJitterMs > 0;
	if (hasJitter) {
		const randomFactor = Math.random();
		const scaledJitter = randomFactor * maxJitterMs;
		const roundedJitter = Math.floor(scaledJitter);
		return roundedJitter;
	}
	return 0;
};

const isSignalAborted = (signal?: AbortSignal): boolean => {
	const isAborted = signal?.aborted === true;
	return isAborted;
};

const sleepWithAbort = (
	durationMs: number,
	hostname: string,
	signal?: AbortSignal,
): Promise<void> => {
	return new Promise<void>((resolve, reject) => {
		const isAlreadyAborted = isSignalAborted(signal);
		if (isAlreadyAborted) {
			reject(createAbortedError(hostname));
			return;
		}

		const onAbort = (): void => {
			clearTimeout(timerId);
			const hasSignal = !!signal;
			if (hasSignal) {
				signal.removeEventListener(ABORT_EVENT_NAME, onAbort);
			}
			reject(createAbortedError(hostname));
		};

		const timerId = setTimeout(() => {
			const hasSignalToClean = !!signal;
			if (hasSignalToClean) {
				signal.removeEventListener(ABORT_EVENT_NAME, onAbort);
			}
			resolve();
		}, durationMs);

		const hasSignal = !!signal;
		if (hasSignal) {
			signal.addEventListener(ABORT_EVENT_NAME, onAbort, { once: true });
		}
	});
};

export const createHostPacer = (config?: THostPacingConfig): IHostPacer => {
	const maxConcurrencyPerHost = normalizePositiveInteger(
		config?.maxConcurrencyPerHost,
	);
	const minIntervalMs = normalizePositiveNumber(config?.minIntervalMs);
	const jitterMs = normalizePositiveNumber(config?.jitterMs);

	const hasConcurrencyLimit = maxConcurrencyPerHost > 0;
	const hasIntervalLimit = minIntervalMs > 0;
	const isPacingEnabled = hasConcurrencyLimit || hasIntervalLimit;
	const isPacingDisabled = !isPacingEnabled;
	if (isPacingDisabled) {
		const noopRelease = (): void => {};
		return {
			acquire: async (): Promise<() => void> => {
				return noopRelease;
			},
		};
	}

	const hostStates = new Map<string, THostState>();

	const getOrCreateHostState = (hostname: string): THostState => {
		const existing = hostStates.get(hostname);
		const hasExisting = !!existing;
		if (hasExisting) {
			return existing;
		}
		const created: THostState = {
			activeCount: 0,
			lastReleaseOrStartMs: 0,
			waiters: [],
		};
		hostStates.set(hostname, created);
		return created;
	};

	const wakeNextWaiter = (state: THostState): void => {
		const isConcurrencyLimited = maxConcurrencyPerHost > 0;
		const isUnlimitedConcurrency = !isConcurrencyLimited;
		if (isUnlimitedConcurrency) {
			return;
		}

		while (true) {
			const hasCapacity = state.activeCount < maxConcurrencyPerHost;
			const hasWaiters = state.waiters.length > 0;
			const canWakeNext = hasCapacity && hasWaiters;
			const cannotWakeNext = !canWakeNext;
			if (cannotWakeNext) {
				return;
			}
			const nextWaiter = state.waiters.shift();
			const isWaiterMissing = !nextWaiter;
			if (isWaiterMissing) {
				return;
			}
			nextWaiter.cleanupAbort();
			const isWaiterSignalAborted = isSignalAborted(nextWaiter.signal);
			if (isWaiterSignalAborted) {
				nextWaiter.reject(createAbortedError(nextWaiter.hostname));
				continue;
			}
			state.activeCount += 1;
			nextWaiter.resolve();
		}
	};

	const waitForConcurrencySlot = (
		state: THostState,
		hostname: string,
		signal?: AbortSignal,
	): Promise<void> => {
		return new Promise<void>((resolve, reject) => {
			const isAlreadyAborted = isSignalAborted(signal);
			if (isAlreadyAborted) {
				reject(createAbortedError(hostname));
				return;
			}

			const waiter: THostWaiter = {
				resolve: resolve,
				reject: reject,
				cleanupAbort: () => {},
				hostname: hostname,
				signal: signal,
			};

			const onAbort = (): void => {
				const waiterIndex = state.waiters.indexOf(waiter);
				const isInQueue = waiterIndex >= 0;
				if (isInQueue) {
					state.waiters.splice(waiterIndex, 1);
				}
				waiter.cleanupAbort();
				reject(createAbortedError(hostname));
			};

			waiter.cleanupAbort = (): void => {
				const hasSignal = !!signal;
				if (hasSignal) {
					signal.removeEventListener(ABORT_EVENT_NAME, onAbort);
				}
			};

			const hasSignal = !!signal;
			if (hasSignal) {
				signal.addEventListener(ABORT_EVENT_NAME, onAbort, { once: true });
			}

			state.waiters.push(waiter);
		});
	};

	const acquire = async (
		hostname: string,
		signal?: AbortSignal,
	): Promise<() => void> => {
		const isInitiallyAborted = isSignalAborted(signal);
		if (isInitiallyAborted) {
			throw createAbortedError(hostname);
		}

		const state = getOrCreateHostState(hostname);
		const isConcurrencyLimited = maxConcurrencyPerHost > 0;
		if (isConcurrencyLimited) {
			const hasAvailableSlot = state.activeCount < maxConcurrencyPerHost;
			if (hasAvailableSlot) {
				state.activeCount += 1;
			} else {
				await waitForConcurrencySlot(state, hostname, signal);
			}
		} else {
			state.activeCount += 1;
		}

		let isReleased = false;
		const releaseSlot = (shouldUpdateTimestamp: boolean): void => {
			if (isReleased) {
				return;
			}
			isReleased = true;
			const decrementedCount = state.activeCount - 1;
			state.activeCount = Math.max(0, decrementedCount);
			if (shouldUpdateTimestamp) {
				const releaseTimestampMs = Date.now();
				state.lastReleaseOrStartMs = Math.max(
					state.lastReleaseOrStartMs,
					releaseTimestampMs,
				);
			}
			wakeNextWaiter(state);
		};

		const release = (): void => {
			releaseSlot(true);
		};

		try {
			const isAbortedAfterSlot = isSignalAborted(signal);
			if (isAbortedAfterSlot) {
				throw createAbortedError(hostname);
			}

			const isIntervalLimited = minIntervalMs > 0;
			if (isIntervalLimited) {
				const nowMs = Date.now();
				const previousTimestampMs = state.lastReleaseOrStartMs;
				const hasPriorActivity = previousTimestampMs > 0;
				if (hasPriorActivity) {
					const nextAllowedAt = previousTimestampMs + minIntervalMs;
					const baseWaitMs = nextAllowedAt - nowMs;
					const jitterOffsetMs = computeRandomJitter(jitterMs);
					const waitMs = baseWaitMs + jitterOffsetMs;
					const needsWait = waitMs > 0;
					if (needsWait) {
						const reservedTimestampMs = nowMs + waitMs;
						state.lastReleaseOrStartMs = reservedTimestampMs;
						try {
							await sleepWithAbort(waitMs, hostname, signal);
						} catch (sleepError: unknown) {
							const isUnchangedReservation =
								state.lastReleaseOrStartMs === reservedTimestampMs;
							if (isUnchangedReservation) {
								state.lastReleaseOrStartMs = previousTimestampMs;
							}
							throw sleepError;
						}
					} else {
						state.lastReleaseOrStartMs = nowMs;
					}
				} else {
					state.lastReleaseOrStartMs = nowMs;
				}
			}

			return release;
		} catch (error: unknown) {
			releaseSlot(false);
			throw error;
		}
	};

	return {
		acquire: acquire,
	};
};
