import { addTags, parseTags } from '../lib/tags';

interface EditOptions {
	title: string;
	tags: string[];
	recentTags: string[];
	/** Present when a lap name can be edited too. */
	name?: { value: string; recent: string[] };
	onSave(tags: string[], name: string): void;
}

const find = <T extends Element>(selector: string) => document.querySelector<T>(selector)!;
const dialog = find<HTMLDialogElement>('.edit-dialog');
const tagChips = find('.edit-tags');
const tagInput = find<HTMLInputElement>('#new-tag');
const nameSection = find<HTMLFieldSetElement>('.edit-name');
const nameChips = find('.edit-names');
const nameInput = find<HTMLInputElement>('#lap-name');

let options: EditOptions;
let selected: string[] = [];
let choices: string[] = [];

function chip(label: string, onClick: () => void) {
	const button = Object.assign(document.createElement('button'), { type: 'button', className: 'chip' });
	button.append(Object.assign(document.createElement('span'), { className: 'chip-label', textContent: label }));
	button.addEventListener('click', onClick);
	return button;
}

function renderTags() {
	tagChips.replaceChildren(
		...choices.map((tag, index) => {
			const on = selected.includes(tag);
			const button = chip(tag, () => {
				selected = on ? selected.filter((item) => item !== tag) : [...selected, tag];
				renderTags();
				(tagChips.children[index] as HTMLElement).focus();
			});
			button.setAttribute('aria-pressed', String(on));
			return button;
		}),
	);
}

/** Selects whatever has been typed, reusing the spelling of a known tag. */
function commitInput() {
	for (const typed of parseTags(tagInput.value)) {
		const known = choices.find((tag) => tag.toLocaleLowerCase() === typed.toLocaleLowerCase());
		if (!known) choices.push(typed);
		selected = addTags(selected, [known ?? typed]);
	}
	tagInput.value = '';
	renderTags();
}

function save(name: string) {
	commitInput();
	dialog.close();
	options.onSave(selected, name.trim());
}

export function openEditor(next: EditOptions) {
	options = next;
	selected = [...next.tags];
	choices = addTags(next.tags, next.recentTags);
	find('.edit-dialog-title').textContent = next.title;
	tagInput.value = '';
	renderTags();

	nameSection.hidden = !next.name;
	nameInput.value = next.name?.value ?? '';
	nameChips.replaceChildren(...(next.name?.recent ?? []).map((name) => chip(name, () => save(name))));
	dialog.showModal();
}

find('.edit-add-button').addEventListener('click', commitInput);
tagInput.addEventListener('keydown', (event) => {
	if (event.key !== 'Enter') return;
	// Enter adds the tag; with nothing typed it saves as usual.
	if (tagInput.value.trim()) {
		event.preventDefault();
		commitInput();
	}
});
dialog.querySelector('form')!.addEventListener('submit', (event) => {
	event.preventDefault();
	save(nameInput.value);
});
find('.edit-cancel').addEventListener('click', () => dialog.close());
