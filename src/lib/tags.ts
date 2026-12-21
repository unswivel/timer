/** A tag starting with "-" excludes the time it is on from the net total. */
export const isNegative = (tag: string) => tag.startsWith('-');

export const hasNegative = (tags: string[] = []) => tags.some(isNegative);

/** Appends tags, skipping case-insensitive duplicates. */
export function addTags(tags: string[], added: string[]): string[] {
	const result = [...tags];
	for (const tag of added) {
		if (!result.some((item) => item.toLocaleLowerCase() === tag.toLocaleLowerCase())) result.push(tag);
	}
	return result;
}

/** Splits comma-separated input into tags. A lone "-" is not a tag. */
export const parseTags = (text: string) =>
	addTags(
		[],
		text
			.split(',')
			.map((tag) => tag.trim().replace(/^-\s+/, '-'))
			.filter((tag) => tag !== '' && tag !== '-'),
	);

/**
 * `duration` minus every stretch carrying a negative tag. The stretches are the
 * laps, plus whatever follows the last one. A negative tag on the run itself
 * excludes all of it.
 */
export function netDuration(
	duration: number,
	laps: { total: number; tags?: string[] }[],
	finalTags?: string[],
	runTags?: string[],
): number {
	if (hasNegative(runTags)) return 0;
	let excluded = 0;
	let previous = 0;
	for (const { total, tags } of laps) {
		if (hasNegative(tags)) excluded += total - previous;
		previous = total;
	}
	if (hasNegative(finalTags)) excluded += duration - previous;
	return duration - excluded;
}
