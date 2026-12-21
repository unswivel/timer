import { list, write } from '../lib/db';
import { projectKey, RUN_PREFIX, runKey, totals, type Run } from '../lib/history';
import { format, formatFull } from '../lib/stopwatch';

const find = <T extends Element>(selector: string) => document.querySelector<T>(selector)!;
const section = find('.history');
const filters = find<HTMLElement>('.history-filters');
const empty = find<HTMLElement>('.history-empty');
const listElement = find('.history-list');

const dates = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });

let runs: Run[] = [];
/** Project key being shown, or null for everything. */
let filter: string | null = null;

function element<K extends keyof HTMLElementTagNameMap>(tag: K, className: string, text = '') {
	return Object.assign(document.createElement(tag), { className, textContent: text });
}

function filterChip(label: string, duration: number, key: string | null) {
	const chip = element('button', 'chip');
	chip.type = 'button';
	chip.setAttribute('aria-pressed', String(filter === key));
	chip.append(element('span', 'chip-label', label), element('span', 'chip-total', format(duration).main));
	chip.addEventListener('click', () => {
		filter = key;
		render();
		filters.querySelector<HTMLElement>('[aria-pressed="true"]')?.focus();
	});
	return chip;
}

function entry(run: Run) {
	const item = element('li', 'run');
	const details = element('details', 'run-entry');
	const summary = element('summary', 'run-summary');
	const date = dates.format(run.createdAt);
	const laps = run.laps.length;
	summary.append(
		element('span', 'run-project', run.project ?? 'No project'),
		element('span', 'run-duration', formatFull(run.duration)),
		element('span', 'run-date', laps ? `${date} · ${laps} ${laps === 1 ? 'lap' : 'laps'}` : date),
	);

	const body = element('div', 'run-details');
	if (laps) {
		const rows = element('ol', 'run-laps');
		run.laps.forEach(({ total, name }, index) => {
			const row = element('li', 'run-lap');
			row.append(
				element('span', 'lap-number', `# ${index + 1}`),
				element('span', 'lap-name', name ?? ''),
				element('span', 'lap-split', formatFull(total - (run.laps[index - 1]?.total ?? 0))),
				element('span', 'lap-total', formatFull(total)),
			);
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
	body.append(remove);

	details.append(summary, body);
	item.append(details);
	return item;
}

function render() {
	const projects = totals(runs);
	// The filtered project may have had its last run deleted.
	if (!projects.some((project) => project.key === filter)) filter = null;

	const all = runs.reduce((sum, run) => sum + run.duration, 0);
	filters.replaceChildren(
		filterChip('All', all, null),
		...projects.map((project) => filterChip(project.name, project.duration, project.key)),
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
