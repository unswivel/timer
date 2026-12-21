import { get, list, set, transact, write } from '../lib/db';
import { remember } from '../lib/recent';
import {
	ARCHIVED,
	isArchived,
	matches,
	REPORTED,
	selectable,
	sumSelected,
	tagStretches,
	untagStretches,
} from '../lib/selection';
import { netOf, projectKey, RUN_PREFIX, runKey, totals, type Run } from '../lib/history';
import { format, formatFull } from '../lib/stopwatch';
import { tagElements } from '../lib/tag-view';
import { addTags, hasNegative } from '../lib/tags';
import { openEditor } from './edit-dialog';
import { openRunEditor } from './run-editor';

const find = <T extends Element>(selector: string) => document.querySelector<T>(selector)!;
const section = find('.history');
const filters = find<HTMLElement>('.history-filters');
const empty = find<HTMLElement>('.history-empty');
const listElement = find('.history-list');
const tools = find<HTMLElement>('.history-tools');
const tagSelect = find<HTMLSelectElement>('#select-tag');
const showArchived = find<HTMLInputElement>('.show-archived-input');
const showArchivedLabel = find('.show-archived-label');
const bar = find<HTMLElement>('.history-bar');
const selectedTotal = find('.total-selected');
const shownTotal = find('.total-shown');
const actions = find<HTMLElement>('.selection-actions');

const dates = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });

let runs: Run[] = [];
/** Project key being shown, or null for everything. */
let filter: string | null = null;
/** Runs expanded on screen, so re-rendering does not collapse them. */
const expanded = new Set<string>();
/** Selected stretch indexes, by run id. Only runs on screen are kept. */
const selection = new Map<string, Set<number>>();
/** The runs passing the project and archive filters. */
let shown: Run[] = [];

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
	const select = element('label', 'select');
	const checkbox = element('input', 'run-select');
	checkbox.type = 'checkbox';
	checkbox.setAttribute('aria-label', `Select run: ${run.project ?? 'No project'}, ${dates.format(run.createdAt)}`);
	checkbox.addEventListener('change', () => {
		selection.set(run.id, new Set(checkbox.checked ? selectable(run).map(({ index }) => index) : []));
		renderSelection();
	});
	select.append(checkbox);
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
		element('span', 'run-selected'),
	);

	const body = element('div', 'run-details');
	// The time after the last lap gets its own row, marked "End".
	const stretches = run.laps.map((lap, index) => ({ ...lap, label: `# ${index + 1}` }));
	if (laps || run.finalTags?.length) {
		stretches.push({ label: 'End', total: run.duration, name: undefined, tags: run.finalTags });
		const rows = element('ol', 'run-laps');
		stretches.forEach(({ label, total, name, tags }, index) => {
			const row = element('li', hasNegative(tags) ? 'run-lap lap-excluded' : 'run-lap');
			if (selectable(run).some((stretch) => stretch.index === index)) {
				const pick = element('input', 'lap-select');
				pick.type = 'checkbox';
				pick.dataset.index = String(index);
				pick.setAttribute('aria-label', `Select ${label === 'End' ? 'time after last lap' : `lap ${index + 1}`}`);
				pick.addEventListener('change', () => {
					const chosen = selection.get(run.id) ?? new Set<number>();
					if (pick.checked) chosen.add(index);
					else chosen.delete(index);
					selection.set(run.id, chosen);
					renderSelection();
				});
				row.append(pick);
			}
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
		selection.delete(run.id);
		await load();
	});
	const edit = element('button', 'run-edit', 'Edit run');
	edit.type = 'button';
	edit.addEventListener('click', () => {
		openRunEditor(run, async () => {
			// Laps may have moved, so the old selection no longer applies.
			selection.delete(run.id);
			await load();
			listElement.querySelector<HTMLElement>(`[data-run="${run.id}"] summary`)?.focus();
		});
	});

	const actions = element('div', 'run-actions');
	actions.append(edit, remove);
	body.append(actions);

	details.append(summary, body);
	item.append(select, details);
	return item;
}

/** Updates checkboxes and totals in place, so focus and open runs stay put. */
function renderSelection() {
	let duration = 0;
	let net = 0;
	let count = 0;
	for (const item of listElement.querySelectorAll<HTMLElement>('.run')) {
		const run = shown.find((candidate) => candidate.id === item.dataset.run)!;
		const chosen = selection.get(run.id) ?? new Set<number>();
		const all = selectable(run);
		const picked = all.filter(({ index }) => chosen.has(index)).length;
		const checkbox = item.querySelector<HTMLInputElement>('.run-select')!;
		checkbox.checked = picked === all.length;
		checkbox.indeterminate = picked > 0 && picked < all.length;
		for (const pick of item.querySelectorAll<HTMLInputElement>('.lap-select')) {
			pick.checked = chosen.has(Number(pick.dataset.index));
		}

		const sum = sumSelected(run, chosen);
		item.querySelector('.run-selected')!.textContent = picked
			? `Selected ${formatFull(sum.duration)}${sum.net === sum.duration ? '' : ` · net ${formatFull(sum.net)}`}`
			: '';
		duration += sum.duration;
		net += sum.net;
		count += picked;
	}

	const total = shown.reduce((sum, run) => sum + run.duration, 0);
	const totalNet = shown.reduce((sum, run) => sum + netOf(run), 0);
	const describe = (time: number, netTime: number) =>
		netTime === time ? formatFull(time) : `${formatFull(time)} (net ${formatFull(netTime)})`;
	selectedTotal.textContent = count ? `Selected ${describe(duration, net)}` : 'Nothing selected';
	shownTotal.textContent = `Overall ${describe(total, totalNet)}`;
	actions.hidden = count === 0;
}

/** Offers every tag in use, keeping the current choice. */
function renderTagChoices() {
	let tags = [REPORTED];
	for (const run of runs) {
		for (const stretch of selectable(run)) tags = addTags(tags, stretch.tags);
	}
	const current = tagSelect.options.length ? tagSelect.value : REPORTED;
	tagSelect.replaceChildren(new Option('Any tag', ''), ...tags.map((tag) => new Option(tag, tag)));
	tagSelect.value = tags.includes(current) ? current : '';
}

function render() {
	const archived = runs.filter(isArchived);
	const available = showArchived.checked ? runs : runs.filter((run) => !archived.includes(run));
	const projects = totals(available);
	// The filtered project may have had its last run deleted or archived.
	if (!projects.some((project) => project.key === filter)) filter = null;
	shown = available.filter((run) => filter === null || projectKey(run) === filter);
	// Totals must never include something that is not on screen.
	for (const id of selection.keys()) {
		if (!shown.some((run) => run.id === id)) selection.delete(id);
	}

	const all = available.reduce((sum, run) => sum + run.duration, 0);
	const allNet = available.reduce((sum, run) => sum + netOf(run), 0);
	filters.replaceChildren(
		filterChip('All', all, allNet, null),
		...projects.map((project) => filterChip(project.name, project.duration, project.net, project.key)),
	);
	filters.hidden = available.length === 0;
	tools.hidden = runs.length === 0;
	bar.hidden = shown.length === 0;
	showArchivedLabel.textContent = `Show archived (${archived.length})`;
	empty.hidden = shown.length > 0;
	empty.textContent = runs.length
		? 'Every run is archived. Turn on “Show archived” to see them.'
		: 'No saved runs yet. Reset the stopwatch to save one.';
	listElement.replaceChildren(...shown.map(entry));
	renderTagChoices();
	renderSelection();
}

/** Replaces the selection with every stretch that does, or does not, match. */
function selectByTag(wanted: boolean) {
	const tag = tagSelect.value || null;
	selection.clear();
	for (const run of shown) {
		const indexes = selectable(run)
			.filter((stretch) => matches(stretch.tags, tag) === wanted)
			.map(({ index }) => index);
		selection.set(run.id, new Set(indexes));
		// Open partly selected runs, to show which laps were picked.
		const card = listElement.querySelector<HTMLElement>(`[data-run="${run.id}"] details`);
		if (card && indexes.length && indexes.length < selectable(run).length) {
			(card as HTMLDetailsElement).open = true;
		}
	}
	renderSelection();
}

/** Applies `change` to the stored copy of every run with a selection. */
async function changeSelected(change: (run: Run, chosen: Set<number>) => Run) {
	const picked = [...selection].filter(([, chosen]) => chosen.size);
	try {
		await transact(
			picked.map(([id]) => runKey(id)),
			(stored) =>
				stored.flatMap((run, position): [string, unknown][] => {
					const [id, chosen] = picked[position];
					// Deleted in another tab: leave it deleted.
					return run ? [[runKey(id), change(run as Run, chosen)]] : [];
				}),
		);
	} catch (error) {
		console.warn('Could not tag the selection', error);
		alert('The selection could not be changed.');
	}
	await load();
}

async function rememberTags(tags: string[]) {
	let recent = (await get<string[]>('recent-tags')) ?? [];
	for (const tag of [...tags].reverse()) recent = remember(recent, tag, 30);
	await set('recent-tags', recent);
}

function addToSelected(tags: string[]) {
	rememberTags(tags).catch((error) => console.warn('Could not save tags', error));
	return changeSelected((run, chosen) => tagStretches(run, chosen, tags));
}

find('.select-tagged').addEventListener('click', () => selectByTag(true));
find('.select-untagged').addEventListener('click', () => selectByTag(false));
showArchived.addEventListener('change', render);
find('.mark-reported').addEventListener('click', () => addToSelected([REPORTED]));
find('.archive-selected').addEventListener('click', () => addToSelected([ARCHIVED]));
find('.clear-selection').addEventListener('click', () => {
	selection.clear();
	renderSelection();
});
find('.add-tags').addEventListener('click', async () => {
	const recentTags = (await get<string[]>('recent-tags')) ?? [];
	openEditor({
		title: 'Add tags to selection',
		tags: [],
		recentTags,
		onSave: (tags) => tags.length && addToSelected(tags),
	});
});
find('.remove-tags').addEventListener('click', () => {
	// Offer only the tags the selection actually has.
	let present: string[] = [];
	for (const run of shown) {
		for (const stretch of selectable(run)) {
			if (selection.get(run.id)?.has(stretch.index)) present = addTags(present, stretch.tags);
		}
	}
	openEditor({
		title: 'Choose tags to remove',
		tags: [],
		recentTags: present,
		onSave: (tags) => tags.length && changeSelected((run, chosen) => untagStretches(run, chosen, tags)),
	});
});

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
