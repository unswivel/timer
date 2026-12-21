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
	/** Identifies the run in history. Set on first start. */
	id?: string;
	/** Epoch ms when the run was first started. */
	createdAt?: number;
	/** Optional project this run belongs to. */
	project?: string;
	/** Optional lap names, keyed by index into `laps`. */
	lapNames?: Record<number, string>;
	/** Tags on the run as a whole. */
	tags?: string[];
	/** Tags of recorded laps, keyed by index into `laps`. */
	lapTags?: Record<number, string[]>;
	/** Tags of the lap in progress. They move to the lap when it is recorded. */
	currentTags?: string[];
}

export const initial: Stopwatch = { startedAt: null, accumulated: 0, laps: [] };

export const elapsed = (watch: Stopwatch, now = Date.now()) =>
	watch.accumulated + (watch.startedAt === null ? 0 : now - watch.startedAt);

export const toggle = (watch: Stopwatch, now = Date.now()): Stopwatch =>
	watch.startedAt === null
		? { ...watch, startedAt: now, id: watch.id ?? crypto.randomUUID(), createdAt: watch.createdAt ?? now }
		: { ...watch, startedAt: null, accumulated: elapsed(watch, now) };

export const lap = (watch: Stopwatch, now = Date.now()): Stopwatch => ({
	...watch,
	laps: [...watch.laps, elapsed(watch, now)],
	lapTags: { ...watch.lapTags, [watch.laps.length]: watch.currentTags ?? [] },
	currentTags: [],
});

/** Time into the lap in progress, or undefined while the stopwatch is not running. */
export const lapElapsed = (watch: Stopwatch, now = Date.now()) =>
	watch.startedAt === null ? undefined : elapsed(watch, now) - (watch.laps.at(-1) ?? 0);

/**
 * Records a lap at an earlier moment. Ignored if the stopwatch was not running
 * then, or already has a lap at or after that point.
 */
export function lapAt(watch: Stopwatch, time: number): Stopwatch {
	if (watch.startedAt === null || time <= watch.startedAt) return watch;
	return elapsed(watch, time) > (watch.laps.at(-1) ?? 0) ? lap(watch, time) : watch;
}

export const recordedLaps = (watch: Stopwatch) =>
	watch.laps.map((total, index) => ({ total, name: watch.lapNames?.[index], tags: watch.lapTags?.[index] }));

/** An empty name removes the lap's name. */
export function nameLap(watch: Stopwatch, index: number, name: string): Stopwatch {
	const lapNames = { ...watch.lapNames };
	if (name) lapNames[index] = name;
	else delete lapNames[index];
	return { ...watch, lapNames };
}

/** Splits a duration into the large "1h 02m 03s" part and the hundredths. */
export function format(ms: number) {
	const total = Math.floor(ms / 10);
	const hundredths = total % 100;
	const seconds = Math.floor(total / 100) % 60;
	const minutes = Math.floor(total / 6000) % 60;
	const hours = Math.floor(total / 360000);
	const pad = (value: number) => String(value).padStart(2, '0');

	return {
		main: `${hours ? `${hours}h ` : ''}${pad(minutes)}m ${pad(seconds)}s`,
		fraction: pad(hundredths),
	};
}

/** "05m 00s" for time left. Part seconds round up, so zero means finished. */
export const formatLeft = (ms: number) => format(Math.ceil(ms / 1000) * 1000).main;

/** `format` as a single string, including hundredths. */
export function formatFull(ms: number) {
	const time = format(ms);
	// The hundredths go before the trailing "s": 02m 03.45s
	return `${time.main.slice(0, -1)}.${time.fraction}s`;
}
