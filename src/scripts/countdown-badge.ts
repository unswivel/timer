import { dismiss, remaining } from '../lib/countdown';
import { formatLeft } from '../lib/stopwatch';
import { apply, subscribe } from './countdown-engine';

const badge = document.querySelector<HTMLElement>('.badge')!;
const time = badge.querySelector('.badge-time')!;
const dismissButton = badge.querySelector<HTMLButtonElement>('.badge-dismiss')!;

subscribe((timer) => {
	badge.hidden = timer.status === 'ready';
	dismissButton.hidden = timer.status !== 'done';
	const left = formatLeft(remaining(timer));
	time.textContent = timer.status === 'done' ? 'Time’s up' : timer.status === 'paused' ? `${left} paused` : left;
});

dismissButton.addEventListener('click', () => apply(dismiss));
