import { get, set } from '../lib/db';
import { fromStretches, toStretches, type Stretch } from '../lib/edit-run';
import { runKey, type Run } from '../lib/history';
import { remember } from '../lib/recent';
import { formatFull } from '../lib/stopwatch';
import { tagElements } from '../lib/tag-view';
import { openEditor } from './edit-dialog';

const TAGS_KEY = 'recent-tags';
const LAP_NAMES_KEY = 'recent-lap-names';

const find = <T extends Element>(selector: string) => document.querySelector<T>(selector)!;
const dialog = find<HTMLDialogElement>('.run-editor');
const projectInput = find<HTMLInputElement>('.run-editor-project');
const startedInput = find<HTMLInputElement>('.run-editor-started');
const runTags = find('.run-editor-tags');
const list = find('.stretch-list');
const template = find<HTMLTemplateElement>('.stretch-template');
const totalText = find('.run-editor-total span');

let run: Run;
let stretches: Stretch[] = [];
let tags: string[] = [];
let initialStarted = '';
let onSaved: () => void;
let recentTags: string[] = [];
let lapNames: string[] = [];

/** The local time format that datetime-local inputs use. */
const toLocalInput = (time: number) =>
	new Date(time - new Date(time).getTimezoneOffset() * 60_000).toISOString().slice(0, 16);

function renderTotal() {
	totalText.textContent = formatFull(stretches.reduce((sum, stretch) => sum + stretch.duration, 0));
}

function rememberTags(used: string[]) {
	for (const tag of [...used].reverse()) recentTags = remember(recentTags, tag, 30);
	set(TAGS_KEY, recentTags).catch((error) => console.warn('Could not save tags', error));
}

function renderStretch(stretch: Stretch, index: number) {
	const item = template.content.firstElementChild!.cloneNode(true) as HTMLElement;
	const isEnd = index === stretches.length - 1;
	const label = !isEnd ? `Lap ${index + 1}` : index === 0 ? 'Time' : 'After last lap';
	item.querySelector('legend')!.textContent = label;

	// Whole hundredths, so the fields never show floating-point noise.
	const hundredths = Math.floor(stretch.duration / 10);
	const inputs = [...item.querySelectorAll('input')];
	const [hours, minutes, seconds] = inputs;
	hours.value = String(Math.floor(hundredths / 360_000));
	minutes.value = String(Math.floor(hundredths / 6000) % 60);
	seconds.value = String((hundredths % 6000) / 100);
	// Only an edited time is recalculated; others keep their exact value.
	for (const input of inputs) {
		input.addEventListener('input', () => {
			const total = Number(hours.value) * 3600 + Number(minutes.value) * 60 + Number(seconds.value);
			stretch.duration = Math.max(0, Math.round(total * 1000));
			renderTotal();
		});
	}

	item.querySelector('.stretch-name')!.textContent = stretch.name ?? '';
	item.querySelector('.stretch-tags')!.append(...tagElements(stretch.tags));

	const edit = item.querySelector<HTMLButtonElement>('.stretch-edit')!;
	edit.textContent = isEnd ? 'Edit tags' : 'Edit name and tags';
	edit.addEventListener('click', () => {
		openEditor({
			title: label,
			tags: stretch.tags ?? [],
			recentTags,
			name: isEnd ? undefined : { value: stretch.name ?? '', recent: lapNames },
			onSave(nextTags, name) {
				stretch.tags = nextTags;
				rememberTags(nextTags);
				if (!isEnd) {
					stretch.name = name || undefined;
					if (name) {
						lapNames = remember(lapNames, name);
						set(LAP_NAMES_KEY, lapNames).catch((error) => console.warn('Could not save lap names', error));
					}
				}
				render();
				list.children[index].querySelector<HTMLElement>('.stretch-edit')!.focus();
			},
		});
	});

	const remove = item.querySelector<HTMLButtonElement>('.stretch-delete')!;
	remove.hidden = isEnd;
	remove.addEventListener('click', () => {
		// Nothing is stored until "Save run", so Cancel brings the lap back.
		stretches.splice(index, 1);
		render();
	});
	return item;
}

function render() {
	runTags.replaceChildren(...tagElements(tags));
	list.replaceChildren(...stretches.map(renderStretch));
	renderTotal();
}

export async function openRunEditor(target: Run, saved: () => void) {
	run = target;
	onSaved = saved;
	stretches = toStretches(run);
	tags = run.tags ?? [];
	projectInput.value = run.project ?? '';
	initialStarted = startedInput.value = toLocalInput(run.createdAt);
	try {
		recentTags = (await get<string[]>(TAGS_KEY)) ?? [];
		lapNames = (await get<string[]>(LAP_NAMES_KEY)) ?? [];
	} catch (error) {
		console.warn('Could not load recent tags', error);
	}
	render();
	dialog.showModal();
}

find('.run-editor-tag-button').addEventListener('click', () => {
	openEditor({
		title: 'Run tags',
		tags,
		recentTags,
		onSave(next) {
			tags = next;
			rememberTags(next);
			render();
		},
	});
});

find('.run-editor-add').addEventListener('click', () => {
	// A new lap goes after the others, before the time following the last lap.
	stretches.splice(stretches.length - 1, 0, { duration: 0 });
	render();
	list.children[stretches.length - 2].querySelector('input')!.focus();
});

find('.run-editor-cancel').addEventListener('click', () => dialog.close());

dialog.querySelector('form')!.addEventListener('submit', async (event) => {
	event.preventDefault();
	const next = fromStretches(run, stretches);
	next.project = projectInput.value.trim() || undefined;
	next.tags = tags;
	// The input has minute precision; leave the time alone unless it was changed.
	if (startedInput.value !== initialStarted) next.createdAt = new Date(startedInput.value).getTime();
	try {
		await set(runKey(next.id), next);
	} catch (error) {
		console.warn('Could not save the run', error);
		alert('The run could not be saved.');
		return;
	}
	dialog.close();
	onSaved();
});
