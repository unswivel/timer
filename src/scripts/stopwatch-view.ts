import { get, set, write } from '../lib/db';
import { runKey, toRun } from '../lib/history';
import { remember } from '../lib/recent';
import { elapsed, format, formatFull, initial, lap, nameLap, recordedLaps, toggle, type Stopwatch } from '../lib/stopwatch';
import { tagElements } from '../lib/tag-view';
import { hasNegative, netDuration } from '../lib/tags';
import { openEditor } from './edit-dialog';

const KEY = 'stopwatch';
const PROJECTS_KEY = 'recent-projects';
const LAP_NAMES_KEY = 'recent-lap-names';
const TAGS_KEY = 'recent-tags';
const find = <T extends Element>(selector: string) => document.querySelector<T>(selector)!;

const root = find<HTMLElement>('.stopwatch');
const hours = find('.dial-hours');
const main = find('.dial-main');
const fraction = find('.dial-fraction');
const list = find('.lap-list');
const toggleButton = find<HTMLButtonElement>('.control-toggle');
const resetButton = find<HTMLButtonElement>('.control-reset');
const lapButton = find<HTMLButtonElement>('.control-lap');

const projectInput = find<HTMLInputElement>('#project-name');
const recentProjects = find<HTMLElement>('.project-recent');
const chipTemplate = find<HTMLTemplateElement>('.project-chip-template');
const runTagButton = find<HTMLButtonElement>('.run-tag-button');
const runTags = find('.run-tags');
const currentTagButton = find<HTMLButtonElement>('.current-tag-button');
const currentTagLabel = find('.current-tag-label');
const currentTags = find('.current-tags');
const net = find<HTMLElement>('.net');
const netTime = find('.net-time');
// The lap list's rows copy this icon.
const tagIcon = currentTagButton.querySelector('svg')!;

let watch: Stopwatch = initial;
let projects: string[] = [];
let lapNames: string[] = [];
let recentTags: string[] = [];
let frame = 0;

const UNDO_MS = 8000;
const undoBar = find<HTMLElement>('.undo-bar');
const undoMessage = find('.undo-message');
const undoButton = find<HTMLButtonElement>('.undo-button');
const toggleLabel = find('.control-toggle .control-label');
/** The run the last reset moved to history, while it can still be restored. */
let discarded: { watch: Stopwatch; runId: string } | null = null;
let undoTimeout = 0;

function renderTime() {
	const total = elapsed(watch);
	const netTotal = netDuration(total, recordedLaps(watch), watch.currentTags, watch.tags);
	net.hidden = netTotal === total;
	netTime.textContent = formatFull(netTotal);
	const time = format(total);
	// "1h 02m 03s" splits into the hours and the rest; without hours it stays whole.
	const [, hourPart = '', rest = time.main] = time.main.match(/^(\d+h) (.*)$/) ?? [];
	hours.textContent = hourPart;
	main.textContent = rest;
	fraction.textContent = time.fraction;
	if (watch.startedAt !== null) frame = requestAnimationFrame(renderTime);
}

const span = (className: string, textContent: string) =>
	Object.assign(document.createElement('span'), { className, textContent });

function renderLaps() {
	const focused = document.activeElement?.closest<HTMLElement>('.lap-button')?.dataset.index;
	const rows = watch.laps.map((total, index) => {
		const row = document.createElement('li');
		const tags = watch.lapTags?.[index];
		row.className = hasNegative(tags) ? 'lap lap-excluded' : 'lap';
		const button = document.createElement('button');
		button.type = 'button';
		button.className = 'lap-button';
		button.dataset.index = String(index);
		button.append(
			span('lap-number', `# ${index + 1}`),
			span('lap-name', watch.lapNames?.[index] ?? ''),
			span('lap-split', formatFull(total - (watch.laps[index - 1] ?? 0))),
			span('lap-total', formatFull(total)),
			tagIcon.cloneNode(true),
		);
		if (tags?.length) {
			const tagList = span('tag-list', '');
			tagList.append(...tagElements(tags));
			button.append(tagList);
		}
		row.append(button);
		return row;
	});
	list.replaceChildren(...rows.reverse());
	if (focused) list.querySelector<HTMLElement>(`[data-index="${focused}"]`)?.focus({ preventScroll: true });
}

function renderProjects(idle: boolean) {
	// Do not overwrite what is being typed.
	if (document.activeElement !== projectInput) projectInput.value = watch.project ?? '';

	const chips = projects.map((name) => {
		const chip = chipTemplate.content.firstElementChild!.cloneNode(true) as HTMLButtonElement;
		chip.querySelector('.chip-label')!.textContent = name;
		const current = !idle && name === watch.project;
		if (current) chip.setAttribute('aria-current', 'true');
		chip.setAttribute('aria-label', `${current && watch.startedAt === null ? 'Resume' : 'Start'} ${name}`);
		// Already timing this project.
		chip.disabled = current && watch.startedAt !== null;
		chip.addEventListener('click', () => startProject(name));
		return chip;
	});
	recentProjects.replaceChildren(...chips);
	recentProjects.hidden = chips.length === 0;
}

function render() {
	const running = watch.startedAt !== null;
	const idle = !running && watch.accumulated === 0;

	root.dataset.status = running ? 'running' : idle ? 'idle' : 'paused';
	toggleLabel.textContent = running ? 'Pause' : idle ? 'Start' : 'Resume';
	toggleButton.dataset.tooltip = running ? 'Pause timing' : idle ? 'Start timing' : 'Resume timing';
	currentTagLabel.textContent = `Tag lap ${watch.laps.length + 1}`;
	currentTags.replaceChildren(...tagElements(watch.currentTags));
	runTags.replaceChildren(...tagElements(watch.tags));
	resetButton.disabled = idle;
	lapButton.disabled = !running;

	cancelAnimationFrame(frame);
	renderTime();
	renderLaps();
	renderProjects(idle);
}

function save(key: string, value: unknown) {
	set(key, value).catch((error) => console.warn(`Could not save ${key}`, error));
}

function update(next: Stopwatch) {
	watch = next;
	render();
	save(KEY, watch);
}

function rememberProject(name: string) {
	projects = remember(projects, name);
	save(PROJECTS_KEY, projects);
}

function rememberTags(tags: string[]) {
	for (const tag of [...tags].reverse()) recentTags = remember(recentTags, tag, 30);
	save(TAGS_KEY, recentTags);
}

runTagButton.addEventListener('click', () => {
	openEditor({
		title: 'Run tags',
		tags: watch.tags ?? [],
		recentTags,
		onSave(tags) {
			rememberTags(tags);
			update({ ...watch, tags });
		},
	});
});

currentTagButton.addEventListener('click', () => {
	const count = watch.laps.length;
	openEditor({
		title: `Tags for lap ${count + 1}`,
		tags: watch.currentTags ?? [],
		recentTags,
		onSave(tags) {
			rememberTags(tags);
			// The countdown may have recorded this lap while the dialog was open.
			if (watch.laps.length === count) update({ ...watch, currentTags: tags });
			else if (watch.laps.length > count) update({ ...watch, lapTags: { ...watch.lapTags, [count]: tags } });
		},
	});
});

list.addEventListener('click', (event) => {
	const button = (event.target as Element).closest<HTMLElement>('.lap-button');
	if (!button) return;
	const index = Number(button.dataset.index);
	const total = watch.laps[index];
	openEditor({
		title: `Lap ${index + 1}`,
		tags: watch.lapTags?.[index] ?? [],
		recentTags,
		name: { value: watch.lapNames?.[index] ?? '', recent: lapNames },
		onSave(tags, name) {
			// The lap may be gone, for example after a reset in another tab.
			if (watch.laps[index] !== total) return;
			rememberTags(tags);
			if (name) {
				lapNames = remember(lapNames, name);
				save(LAP_NAMES_KEY, lapNames);
			}
			update(nameLap({ ...watch, lapTags: { ...watch.lapTags, [index]: tags } }, index, name));
		},
	});
});

projectInput.addEventListener('change', () => {
	const project = projectInput.value.trim() || undefined;
	const onClock = watch.startedAt !== null || watch.accumulated > 0;
	// A project only counts as recent once time has been recorded against it.
	if (project && onClock) rememberProject(project);
	update({ ...watch, project });
});
projectInput.addEventListener('keydown', (event) => event.key === 'Enter' && projectInput.blur());

function dismissUndo() {
	clearTimeout(undoTimeout);
	discarded = null;
	undoBar.hidden = true;
}

function expireUndo() {
	// Do not remove the button from under a keyboard user.
	if (undoButton.matches(':focus-visible')) undoTimeout = window.setTimeout(expireUndo, UNDO_MS);
	else dismissUndo();
}

/** Moves the current run to history and replaces it with `next`, offering Undo. */
function finishRun(next: Stopwatch) {
	dismissUndo();
	const run = toRun(watch);
	discarded = { watch, runId: run.id };
	undoMessage.textContent = 'Saved to history';
	undoBar.hidden = false;
	undoTimeout = window.setTimeout(expireUndo, UNDO_MS);
	watch = next;
	render();
	// One transaction, so the run cannot be cleared without being saved.
	write([
		[KEY, next],
		[runKey(run.id), run],
	]).catch((error) => console.warn('Could not save the run', error));
}

function reset() {
	const fromKeyboard = resetButton.matches(':focus-visible');
	finishRun(initial);
	if (fromKeyboard) undoButton.focus();
}

/** One tap on a recent project: resume it, or save the current run and start it. */
function startProject(name: string) {
	const onClock = watch.startedAt !== null || watch.accumulated > 0;
	rememberProject(name);
	if (onClock && watch.project !== name) {
		finishRun(toggle({ ...initial, project: name }));
	} else {
		dismissUndo();
		update(toggle(onClock ? watch : { ...watch, project: name }));
	}
	toggleButton.focus({ preventScroll: true });
}

toggleButton.addEventListener('click', () => {
	// Starting again replaces the old run, so it can no longer be restored.
	dismissUndo();
	if (watch.project && watch.startedAt === null) rememberProject(watch.project);
	update(toggle(watch));
});
lapButton.addEventListener('click', () => update(lap(watch)));
resetButton.addEventListener('click', reset);
undoButton.addEventListener('click', () => {
	if (!discarded) return;
	// Restoring a running stopwatch keeps it running, as if never reset.
	watch = discarded.watch;
	render();
	write([[KEY, watch]], [runKey(discarded.runId)]).catch((error) => console.warn('Could not undo', error));
	dismissUndo();
	toggleButton.focus({ preventScroll: true });
});

// Restore before enabling input, so a tap cannot overwrite saved state.
async function restore() {
	try {
		const stored = (await get<Stopwatch>(KEY)) ?? initial;
		// Another tab changed the stopwatch, which Undo must not overwrite.
		if (JSON.stringify(stored) !== JSON.stringify(watch)) dismissUndo();
		watch = stored;
		projects = (await get<string[]>(PROJECTS_KEY)) ?? [];
		lapNames = (await get<string[]>(LAP_NAMES_KEY)) ?? [];
		recentTags = (await get<string[]>(TAGS_KEY)) ?? [];
	} catch (error) {
		console.warn('Could not load stopwatch', error);
	}
	render();
	toggleButton.disabled = false;
	runTagButton.disabled = false;
	currentTagButton.disabled = false;
}

restore();

// The countdown recorded a lap, or another tab changed the stopwatch.
window.addEventListener('stopwatch-changed', (event) => {
	watch = (event as CustomEvent<Stopwatch>).detail;
	render();
});

// Pick up changes made elsewhere when returning via back/forward or another tab.
window.addEventListener('pageshow', (event) => event.persisted && restore());
document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && restore());
