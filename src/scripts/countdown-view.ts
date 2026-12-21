import { unlockAlarm } from '../lib/alarm';
import { align, initial, remaining, reset, setDuration, toggle, type Countdown } from '../lib/countdown';
import { formatLeft, lapElapsed } from '../lib/stopwatch';
import { apply, subscribe } from './countdown-engine';

const find = <T extends Element>(selector: string) => document.querySelector<T>(selector)!;

const root = find<HTMLElement>('.countdown');
const fields = [...document.querySelectorAll<HTMLInputElement>('.duration input')];
const hours = find('.countdown-hours');
const time = find('.countdown-time');
const progress = find<SVGCircleElement>('.countdown-progress');
const message = find('.countdown-message');
const autoLap = find<HTMLInputElement>('.option-auto-lap');
const autoRestart = find<HTMLInputElement>('.option-auto-restart');
const syncLap = find<HTMLInputElement>('.option-sync');
const list = find('.countdown-laps');
const toggleButton = find<HTMLButtonElement>('.control-toggle');
const toggleLabel = find('.control-toggle .control-label');
const resetButton = find<HTMLButtonElement>('.control-reset');

const clock = new Intl.DateTimeFormat(undefined, { timeStyle: 'medium' });

let timer: Countdown = initial;
/** What is on screen, so ticks only redraw the time. */
let drawn: Countdown | undefined;

function renderTime() {
	const left = remaining(timer);
	const text = formatLeft(left);
	const [, hourPart = '', rest = text] = text.match(/^(\d+h) (.*)$/) ?? [];
	hours.textContent = hourPart;
	time.textContent = rest;
	// The ring empties as time runs out.
	progress.style.strokeDashoffset = String(1 - left / timer.duration);
}

function renderFields() {
	const total = Math.round(timer.duration / 1000);
	const values: Record<string, number> = { h: Math.floor(total / 3600), m: Math.floor(total / 60) % 60, s: total % 60 };
	for (const field of fields) {
		// Do not overwrite what is being typed.
		if (field !== document.activeElement) field.value = String(values[field.dataset.unit!]);
	}
}

function renderLaps() {
	const rows = timer.laps.map(({ number, duration, finishedAt }) => {
		const row = document.createElement('li');
		row.className = 'countdown-lap';
		for (const text of [`# ${number}`, formatLeft(duration), clock.format(finishedAt)]) {
			row.append(Object.assign(document.createElement('span'), { textContent: text }));
		}
		return row;
	});
	list.replaceChildren(...rows.reverse());
}

function render() {
	const { status } = timer;
	root.dataset.status = status;
	message.textContent = status === 'done' ? 'Time’s up' : '';
	toggleLabel.textContent = status === 'running' ? 'Pause' : status === 'paused' ? 'Resume' : 'Start';
	toggleButton.disabled = timer.duration <= 0;
	resetButton.disabled = status === 'ready' && timer.laps.length === 0;
	autoLap.disabled = false;
	autoLap.checked = timer.autoLap;
	autoRestart.disabled = !timer.autoLap;
	autoRestart.checked = timer.autoLap && timer.autoRestart;
	syncLap.disabled = false;
	syncLap.checked = Boolean(timer.syncLap);
	renderFields();
	renderTime();
	renderLaps();
}

subscribe((next) => {
	timer = next;
	if (timer === drawn) return renderTime();
	drawn = timer;
	render();
});

toggleButton.addEventListener('click', () => {
	unlockAlarm();
	// The moment of the tap, not of the save that follows it.
	const now = Date.now();
	apply((current, watch) => toggle(current, now, lapElapsed(watch, now)));
});
resetButton.addEventListener('click', () => apply(reset));
autoLap.addEventListener('change', () => {
	const { checked } = autoLap;
	apply((current) => ({ ...current, autoLap: checked }));
});
autoRestart.addEventListener('change', () => {
	const { checked } = autoRestart;
	apply((current) => ({ ...current, autoRestart: checked }));
});
syncLap.addEventListener('change', () => {
	const { checked } = syncLap;
	// Turning it on re-times a countdown that is already running.
	apply((current, watch) => {
		const next = { ...current, syncLap: checked };
		return checked ? align(next, lapElapsed(watch)) : next;
	});
});

for (const field of fields) {
	field.addEventListener('input', () => {
		const value = (unit: string) => {
			const input = fields.find((item) => item.dataset.unit === unit)!;
			return Math.min(Number(input.max), Math.max(0, Math.floor(Number(input.value) || 0)));
		};
		const duration = (value('h') * 3600 + value('m') * 60 + value('s')) * 1000;
		apply((current) => setDuration(current, duration));
	});
	field.addEventListener('focus', () => field.select());
	field.addEventListener('blur', renderFields);
}
