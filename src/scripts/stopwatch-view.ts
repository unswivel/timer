import { get, set } from '../lib/db';
import { remember } from '../lib/recent';
import { elapsed, format, initial, lap, nameLap, toggle, type Stopwatch } from '../lib/stopwatch';

const KEY = 'stopwatch';
const PROJECTS_KEY = 'recent-projects';
const LAP_NAMES_KEY = 'recent-lap-names';
const find = <T extends Element>(selector: string) => document.querySelector<T>(selector)!;

const root = find<HTMLElement>('.stopwatch');
const main = find('.dial-main');
const fraction = find('.dial-fraction');
const list = find('.lap-list');
const toggleButton = find<HTMLButtonElement>('.control-toggle');
const resetButton = find<HTMLButtonElement>('.control-reset');
const lapButton = find<HTMLButtonElement>('.control-lap');

const projectInput = find<HTMLInputElement>('#project-name');
const recentProjects = find<HTMLElement>('.project-recent');
const chipTemplate = find<HTMLTemplateElement>('.project-chip-template');
const dialog = find<HTMLDialogElement>('.lap-dialog');
const dialogTitle = find('.lap-dialog-title');
const dialogRecent = find('.lap-dialog-recent');
const lapInput = find<HTMLInputElement>('#lap-name');

let watch: Stopwatch = initial;
let projects: string[] = [];
let lapNames: string[] = [];
/** The lap being named, identified by index and total so a change is noticed. */
let naming: { index: number; total: number } | null = null;
let frame = 0;

const UNDO_MS = 8000;
const undoBar = find<HTMLElement>('.undo-bar');
const undoButton = find<HTMLButtonElement>('.undo-button');
const toggleLabel = find('.control-toggle .control-label');
/** The state that the last reset discarded, while it can still be restored. */
let discarded: Stopwatch | null = null;
let undoTimeout = 0;

function renderTime() {
	const time = format(elapsed(watch));
	main.textContent = time.main;
	fraction.textContent = time.fraction;
	if (watch.startedAt !== null) frame = requestAnimationFrame(renderTime);
}

const formatFull = (ms: number) => {
	const time = format(ms);
	return `${time.main}.${time.fraction}`;
};

const span = (className: string, textContent: string) =>
	Object.assign(document.createElement('span'), { className, textContent });

function renderLaps() {
	const focused = document.activeElement?.closest<HTMLElement>('.lap-button')?.dataset.index;
	const rows = watch.laps.map((total, index) => {
		const row = document.createElement('li');
		row.className = 'lap';
		const button = document.createElement('button');
		button.type = 'button';
		button.className = 'lap-button';
		button.dataset.index = String(index);
		button.append(
			span('lap-number', `# ${index + 1}`),
			span('lap-name', watch.lapNames?.[index] ?? ''),
			span('lap-split', formatFull(total - (watch.laps[index - 1] ?? 0))),
			span('lap-total', formatFull(total)),
		);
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
		chip.setAttribute('aria-label', `Start ${name}`);
		// Only from a cleared stopwatch, so a tap cannot discard recorded time.
		chip.disabled = !idle;
		if (!idle && name === watch.project) chip.setAttribute('aria-current', 'true');
		chip.addEventListener('click', () => {
			dismissUndo();
			rememberProject(name);
			update(toggle({ ...initial, project: name }));
			toggleButton.focus({ preventScroll: true });
		});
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

function saveLapName(value: string) {
	const name = value.trim();
	// The lap may be gone, for example after a reset in another tab.
	if (naming && watch.laps[naming.index] === naming.total) {
		if (name) {
			lapNames = remember(lapNames, name);
			save(LAP_NAMES_KEY, lapNames);
		}
		update(nameLap(watch, naming.index, name));
	}
	dialog.close();
}

list.addEventListener('click', (event) => {
	const button = (event.target as Element).closest<HTMLElement>('.lap-button');
	if (!button) return;
	const index = Number(button.dataset.index);
	naming = { index, total: watch.laps[index] };
	dialogTitle.textContent = `Name lap ${index + 1}`;
	lapInput.value = watch.lapNames?.[index] ?? '';
	dialogRecent.replaceChildren(
		...lapNames.map((name) => {
			const chip = Object.assign(document.createElement('button'), { type: 'button', className: 'chip' });
			chip.append(span('chip-label', name));
			chip.addEventListener('click', () => saveLapName(name));
			return chip;
		}),
	);
	dialog.showModal();
});

dialog.querySelector('form')!.addEventListener('submit', (event) => {
	event.preventDefault();
	saveLapName(lapInput.value);
});
find('.lap-dialog-cancel').addEventListener('click', () => dialog.close());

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

function reset() {
	const fromKeyboard = resetButton.matches(':focus-visible');
	dismissUndo();
	discarded = watch;
	undoBar.hidden = false;
	undoTimeout = window.setTimeout(expireUndo, UNDO_MS);
	update(initial);
	if (fromKeyboard) undoButton.focus();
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
	update(discarded);
	dismissUndo();
	toggleButton.focus({ preventScroll: true });
});

// Restore before enabling input, so a tap cannot overwrite saved state.
async function restore() {
	try {
		watch = (await get<Stopwatch>(KEY)) ?? initial;
		projects = (await get<string[]>(PROJECTS_KEY)) ?? [];
		lapNames = (await get<string[]>(LAP_NAMES_KEY)) ?? [];
	} catch (error) {
		console.warn('Could not load stopwatch', error);
	}
	// Another tab may have started a new run, which Undo must not overwrite.
	if (watch.startedAt !== null || watch.accumulated > 0) dismissUndo();
	render();
	toggleButton.disabled = false;
}

restore();

// Pick up changes made elsewhere when returning via back/forward or another tab.
window.addEventListener('pageshow', (event) => event.persisted && restore());
document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && restore());
