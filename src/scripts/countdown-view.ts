import { soundAlarm, unlockAlarm } from '../lib/alarm';
import { advance, initial, remaining, reset, setDuration, toggle, type Countdown } from '../lib/countdown';
import { get, set } from '../lib/db';
import { format } from '../lib/stopwatch';

// Separate from the stopwatch, and never written to history.
const KEY = 'countdown';

const find = <T extends Element>(selector: string) => document.querySelector<T>(selector)!;

const root = find<HTMLElement>('.countdown');
const fields = [...document.querySelectorAll<HTMLInputElement>('.duration input')];
const hours = find('.countdown-hours');
const time = find('.countdown-time');
const progress = find<SVGCircleElement>('.countdown-progress');
const message = find('.countdown-message');
const autoLap = find<HTMLInputElement>('.option-auto-lap');
const autoRestart = find<HTMLInputElement>('.option-auto-restart');
const list = find('.countdown-laps');
const toggleButton = find<HTMLButtonElement>('.control-toggle');
const toggleLabel = find('.control-toggle .control-label');
const resetButton = find<HTMLButtonElement>('.control-reset');

const clock = new Intl.DateTimeFormat(undefined, { timeStyle: 'medium' });

let timer: Countdown = initial;
let interval = 0;
let loaded = false;

/** "05m 00s", or "1h 05m 00s". Part seconds round up, so zero means finished. */
const formatLeft = (ms: number) => format(Math.ceil(ms / 1000) * 1000).main;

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
	renderFields();
	renderTime();
	renderLaps();

	clearInterval(interval);
	// An interval, not animation frames: those stop in a background tab.
	if (status === 'running') interval = window.setInterval(tick, 200);
}

function save() {
	set(KEY, timer).catch((error) => console.warn('Could not save the timer', error));
}

function update(next: Countdown) {
	timer = next;
	render();
	save();
}

/** Applies anything that has reached zero, sounding the alarm once. */
function catchUp() {
	const result = advance(timer);
	if (!result.finished) return false;
	soundAlarm();
	update(result.timer);
	return true;
}

function tick() {
	if (!catchUp()) renderTime();
}

/** Acts on the up-to-date state, in case zero passed since the last tick. */
function act(change: (current: Countdown) => Countdown) {
	catchUp();
	update(change(timer));
}

toggleButton.addEventListener('click', () => {
	unlockAlarm();
	act(toggle);
});
resetButton.addEventListener('click', () => act(reset));
autoLap.addEventListener('change', () => act((current) => ({ ...current, autoLap: autoLap.checked })));
autoRestart.addEventListener('change', () => act((current) => ({ ...current, autoRestart: autoRestart.checked })));

for (const field of fields) {
	field.addEventListener('input', () => {
		const value = (unit: string) => {
			const input = fields.find((item) => item.dataset.unit === unit)!;
			return Math.min(Number(input.max), Math.max(0, Math.floor(Number(input.value) || 0)));
		};
		update(setDuration(timer, (value('h') * 3600 + value('m') * 60 + value('s')) * 1000));
	});
	field.addEventListener('focus', () => field.select());
	field.addEventListener('blur', renderFields);
}

async function restore() {
	try {
		timer = (await get<Countdown>(KEY)) ?? initial;
	} catch (error) {
		console.warn('Could not load the timer', error);
	}
	loaded = true;
	if (!catchUp()) render();
}

restore();

window.addEventListener('pageshow', (event) => event.persisted && restore());
document.addEventListener('visibilitychange', () => {
	// A running timer is already current in memory; reloading it could replay the alarm.
	if (document.visibilityState !== 'visible' || !loaded) return;
	if (timer.status === 'running') tick();
	else restore();
});
