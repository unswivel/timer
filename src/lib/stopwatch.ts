/**
 * Stopwatch state. Time is derived from wall-clock timestamps rather than
 * counted ticks, so it stays correct across reloads and backgrounded tabs.
 */
export interface Stopwatch {
	/** Epoch ms when the current run began, or null while stopped. */
	startedAt: number | null;
	/** Time accumulated by earlier runs, in ms. */
	accumulated: number;
	/** Total elapsed time at each lap, oldest first. */
	laps: number[];
	/** Optional project this run belongs to. */
	project?: string;
	/** Optional lap names, keyed by index into `laps`. */
	lapNames?: Record<number, string>;
}

export const initial: Stopwatch = { startedAt: null, accumulated: 0, laps: [] };

export const elapsed = (watch: Stopwatch, now = Date.now()) =>
	watch.accumulated + (watch.startedAt === null ? 0 : now - watch.startedAt);

export const toggle = (watch: Stopwatch, now = Date.now()): Stopwatch =>
	watch.startedAt === null
		? { ...watch, startedAt: now }
		: { ...watch, startedAt: null, accumulated: elapsed(watch, now) };

export const lap = (watch: Stopwatch, now = Date.now()): Stopwatch => ({
	...watch,
	laps: [...watch.laps, elapsed(watch, now)],
});

/** An empty name removes the lap's name. */
export function nameLap(watch: Stopwatch, index: number, name: string): Stopwatch {
	const lapNames = { ...watch.lapNames };
	if (name) lapNames[index] = name;
	else delete lapNames[index];
	return { ...watch, lapNames };
}

/** Splits a duration into the large "h:mm:ss" part and the hundredths. */
export function format(ms: number) {
	const total = Math.floor(ms / 10);
	const hundredths = total % 100;
	const seconds = Math.floor(total / 100) % 60;
	const minutes = Math.floor(total / 6000) % 60;
	const hours = Math.floor(total / 360000);
	const pad = (value: number) => String(value).padStart(2, '0');

	return {
		main: hours ? `${hours}:${pad(minutes)}:${pad(seconds)}` : `${pad(minutes)}:${pad(seconds)}`,
		fraction: pad(hundredths),
	};
}
