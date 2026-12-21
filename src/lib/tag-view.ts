import { isNegative } from './tags';

export const tagElements = (tags: string[] = []) =>
	tags.map((tag) =>
		Object.assign(document.createElement('span'), {
			className: isNegative(tag) ? 'tag tag-negative' : 'tag',
			textContent: tag,
		}),
	);
