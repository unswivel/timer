import type { Run } from './history';

/** A timed part of a run: each lap, then whatever followed the last one. */
export interface Stretch {
	duration: number;
	name?: string;
	tags?: string[];
}

/** Always ends with the part after the last lap, which may be empty. */
export function toStretches(run: Run): Stretch[] {
	const stretches: Stretch[] = run.laps.map(({ total, name, tags }, index) => ({
		duration: total - (run.laps[index - 1]?.total ?? 0),
		name,
		tags,
	}));
	stretches.push({ duration: run.duration - (run.laps.at(-1)?.total ?? 0), tags: run.finalTags });
	return stretches;
}

/** Rebuilds lap totals and the run's duration from edited stretches. */
export function fromStretches(run: Run, stretches: Stretch[]): Run {
	let total = 0;
	const laps = stretches.slice(0, -1).map(({ duration, name, tags }) => ({ total: (total += duration), name, tags }));
	const last = stretches.at(-1)!;
	return { ...run, laps, finalTags: last.tags, duration: total + last.duration };
}
