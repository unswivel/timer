import { elapsed, type Stopwatch } from './stopwatch';

/** Runs share the key-value store with other state, under this key prefix. */
export const RUN_PREFIX = 'run:';

export const runKey = (id: string) => RUN_PREFIX + id;

/** A finished stopwatch run. */
export interface Run {
	id: string;
	project?: string;
	/** Epoch ms when the run was first started. */
	createdAt: number;
	/** Timed duration in ms, excluding pauses. */
	duration: number;
	laps: { total: number; name?: string }[];
}

export const toRun = (watch: Stopwatch, now = Date.now()): Run => ({
	// State saved before history existed has no id or start time.
	id: watch.id ?? crypto.randomUUID(),
	project: watch.project,
	createdAt: watch.createdAt ?? now - elapsed(watch, now),
	duration: elapsed(watch, now),
	laps: watch.laps.map((total, index) => ({ total, name: watch.lapNames?.[index] })),
});

export interface ProjectTotal {
	/** Lower-cased name, or '' for runs without a project. */
	key: string;
	name: string;
	duration: number;
}

export const projectKey = (run: Run) => run.project?.toLocaleLowerCase() ?? '';

/** Time per project, in the order the projects first appear in `runs`. */
export function totals(runs: Run[]): ProjectTotal[] {
	const byKey = new Map<string, ProjectTotal>();
	for (const run of runs) {
		const key = projectKey(run);
		const total = byKey.get(key) ?? { key, name: run.project ?? 'No project', duration: 0 };
		total.duration += run.duration;
		byKey.set(key, total);
	}
	return [...byKey.values()];
}
