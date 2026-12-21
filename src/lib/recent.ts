/** Most-recent-first list of names, without case-insensitive duplicates. */
export function remember(list: string[], name: string, limit = 6): string[] {
	const key = name.toLocaleLowerCase();
	return [name, ...list.filter((item) => item.toLocaleLowerCase() !== key)].slice(0, limit);
}
