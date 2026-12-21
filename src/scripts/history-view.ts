import { list, write } from '../lib/db';
import { netOf, projectKey, RUN_PREFIX, runKey, totals, type Run } from '../lib/history';
import { format, formatFull } from '../lib/stopwatch';
import { tagElements } from '../lib/tag-view';
import { hasNegative } from '../lib/tags';
import { openRunEditor } from './run-editor';

const find = <T extends Element>(selector: string) => document.querySelector<T>(selector)!;
const section = find('.history');
const filters = find<HTMLElement>('.history-filters');
const empty = find<HTMLElement>('.history-empty');
const listElement = find('.history-list');

const dates = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });

let runs: Run[] = [];
/** Project key being shown, or null for everything. */
let filter: string | null = null;
/** Runs expanded on screen, so re-rendering does not collapse them. */
const expanded = new Set<string>();

function element<K extends keyof HTMLElementTagNameMap>(tag: K, className: string, text = '') {
	return Object.assign(document.createElement(tag), { className, textContent: text });
}

function filterChip(label: string, duration: number, net: number, key: string | null) {
	const chip = element('button', 'chip');
	chip.type = 'button';
	chip.setAttribute('aria-pressed', String(filter === key));
	chip.append(element('span', 'chip-label', label), element('span', 'chip-total', format(duration).main));
	if (net !== duration) chip.append(element('span', 'chip-net', `net ${format(net).main}`));
	chip.addEventListener('click', () => {
		filter = key;
		render();
		filters.querySelector<HTMLElement>('[aria-pressed="true"]')?.focus();
	});
	return chip;
}

function entry(run: Run) {
	const item = element('li', 'run');
	item.dataset.run = run.id;
	const details = element('details', 'run-entry');
	const summary = element('summary', 'run-summary');
	details.open = expanded.has(run.id);
	details.addEventListener('toggle', () => (details.open ? expanded.add(run.id) : expanded.delete(run.id)));
	const date = dates.format(run.createdAt);
	const laps = run.laps.length;
	const net = netOf(run);
	const durations = element('span', 'run-duration');
	durations.append(element('span', 'run-total', formatFull(run.duration)));
	if (net !== run.duration) durations.append(element('span', 'run-net', `net ${formatFull(net)}`));
	const tags = element('span', 'run-tags tag-list');
	tags.append(...tagElements(run.tags));
	summary.append(
		element('span', 'run-project', run.project ?? 'No project'),
		durations,
		element('span', 'run-date', laps ? `${date} · ${laps} ${laps === 1 ? 'lap' : 'laps'}` : date),
		tags,
	);

	const body = element('div', 'run-details');
	// The time after the last lap gets its own row, marked "End".
	const stretches = run.laps.map((lap, index) => ({ ...lap, label: `# ${index + 1}` }));
	if (laps || run.finalTags?.length) {
		stretches.push({ label: 'End', total: run.duration, name: undefined, tags: run.finalTags });
		const rows = element('ol', 'run-laps');
		stretches.forEach(({ label, total, name, tags }, index) => {
			const row = element('li', hasNegative(tags) ? 'run-lap lap-excluded' : 'run-lap');
			row.append(
				element('span', 'lap-number', label),
				element('span', 'lap-name', name ?? ''),
				element('span', 'lap-split', formatFull(total - (stretches[index - 1]?.total ?? 0))),
				element('span', 'lap-total', formatFull(total)),
			);
			if (tags?.length) {
				const tagList = element('span', 'tag-list');
				tagList.append(...tagElements(tags));
				row.append(tagList);
			}
			rows.append(row);
		});
		body.append(rows);
	}

	const remove = element('button', 'run-delete', 'Delete run');
	remove.type = 'button';
	remove.addEventListener('click', async () => {
		if (!confirm(`Delete this ${formatFull(run.duration)} run? This cannot be undone.`)) return;
		await write([], [runKey(run.id)]);
		await load();
	});
	const edit = element('button', 'run-edit', 'Edit run');
	edit.type = 'button';
	edit.addEventListener('click', () => {
		openRunEditor(run, async () => {
			await load();
			listElement.querySelector<HTMLElement>(`[data-run="${run.id}"] summary`)?.focus();
		});
	});

	const actions = element('div', 'run-actions');
	actions.append(edit, remove);
	body.append(actions);

	details.append(summary, body);
	item.append(details);
	return item;
}

function render() {
	const projects = totals(runs);
	// The filtered project may have had its last run deleted.
	if (!projects.some((project) => project.key === filter)) filter = null;

	const all = runs.reduce((sum, run) => sum + run.duration, 0);
	const allNet = runs.reduce((sum, run) => sum + netOf(run), 0);
	filters.replaceChildren(
		filterChip('All', all, allNet, null),
		...projects.map((project) => filterChip(project.name, project.duration, project.net, project.key)),
	);
	filters.hidden = runs.length === 0;
	empty.hidden = runs.length > 0;
	listElement.replaceChildren(
		...runs.filter((run) => filter === null || projectKey(run) === filter).map(entry),
	);
}

async function load() {
	try {
		runs = (await list<Run>(RUN_PREFIX)).sort((a, b) => b.createdAt - a.createdAt);
		render();
	} catch (error) {
		console.warn('Could not load history', error);
		empty.textContent = 'History could not be loaded.';
		empty.hidden = false;
	}
	section.setAttribute('aria-busy', 'false');
}

load();
window.addEventListener('pageshow', (event) => event.persisted && load());
document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && load());
