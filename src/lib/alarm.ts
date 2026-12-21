/** A short beep and vibration, without any audio files. */
let audio: AudioContext | undefined;

/** Browsers only allow sound after a gesture, so call this from a tap. */
export function unlockAlarm() {
	audio ??= new AudioContext();
	audio.resume().catch(() => {});
}

export function soundAlarm() {
	navigator.vibrate?.([200, 100, 200, 100, 200]);
	if (audio?.state !== 'running') return;
	for (let beep = 0; beep < 3; beep++) {
		const start = audio.currentTime + beep * 0.3;
		const oscillator = audio.createOscillator();
		const gain = audio.createGain();
		oscillator.frequency.value = 880;
		gain.gain.setValueAtTime(0.3, start);
		gain.gain.exponentialRampToValueAtTime(0.001, start + 0.2);
		oscillator.connect(gain).connect(audio.destination);
		oscillator.start(start);
		oscillator.stop(start + 0.2);
	}
}
