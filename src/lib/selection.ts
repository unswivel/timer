/**
 * Selecting and tagging parts of saved runs. A part is a "stretch": a lap, or
 * the time after the last one. Each also carries its run's tags.
 */
import { fromStretches, toStretches, type Stretch } from './edit-run';
import type { Run } from './history';
import { addTags, hasNegative } from './tags';

export const REPORTED = 'reported';
export const ARCHIVED = 'archived';

const same = (a: string, b: string) => a.toLocaleLowerCase() === b.toLocaleLowerCase();
const includes = (tags: string[], tag: string) => tags.some((item) => same(item, tag));
const without = (tags: string[] = [], removed: string[]) => tags.filter((tag) => !includes(removed, tag));

/** The stretches worth selecting: the empty one left after a final lap is not. */
export function selectable(run: Run): { index: number; duration: number; tags: string[] }[] {
	const all = toStretches(run).map((stretch, index) => ({
		index,
		duration: stretch.duration,
		tags: addTags(run.tags ?? [], stretch.tags ?? []),
	}));
	const timed = all.filter((stretch) => stretch.duration > 0);
	return timed.length ? timed : all.slice(0, 1);
}

/** Whether `tags` holds `tag`, or any tag at all when `tag` is null. */
export const matches = (tags: string[], tag: string | null) => (tag === null ? tags.length > 0 : includes(tags, tag));

/** Archived as a whole, or through every one of its stretches. */
export const isArchived = (run: Run) => selectable(run).every((stretch) => includes(stretch.tags, ARCHIVED));

/** Total and net time of the chosen stretches of a run. */
export function sumSelected(run: Run, chosen: Set<number>) {
	let duration = 0;
	let net = 0;
	for (const stretch of selectable(run)) {
		if (!chosen.has(stretch.index)) continue;
		duration += stretch.duration;
		if (!hasNegative(stretch.tags)) net += stretch.duration;
	}
	return { duration, net };
}

const coversRun = (run: Run, chosen: Set<number>) => selectable(run).every(({ index }) => chosen.has(index));

/** Tags the chosen stretches, or the run itself when all of it is chosen. */
export function tagStretches(run: Run, chosen: Set<number>, tags: string[]): Run {
	if (coversRun(run, chosen)) return { ...run, tags: addTags(run.tags ?? [], tags) };
	const stretches = toStretches(run).map((stretch, index) =>
		chosen.has(index) ? { ...stretch, tags: addTags(stretch.tags ?? [], tags) } : stretch,
	);
	return fromStretches(run, stretches);
}

/** Removes tags from the chosen stretches only. */
export function untagStretches(run: Run, chosen: Set<number>, tags: string[]): Run {
	// A tag on the run covers every stretch: the others have to keep it themselves.
	const fromRun = coversRun(run, chosen) ? [] : (run.tags ?? []).filter((tag) => includes(tags, tag));
	const stretches: Stretch[] = toStretches(run).map((stretch, index) => ({
		...stretch,
		tags: chosen.has(index) ? without(stretch.tags, tags) : addTags(stretch.tags ?? [], fromRun),
	}));
	return { ...fromStretches(run, stretches), tags: without(run.tags, tags) };
}
