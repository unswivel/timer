// @ts-check
import { createHash } from 'node:crypto';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * Writes dist/sw.js after the build, precaching every emitted file.
 * The cache name is a hash of the file contents, so each deploy that changes
 * anything installs a fresh cache.
 *
 * @returns {import('astro').AstroIntegration}
 */
export default function serviceWorker() {
	return {
		name: 'service-worker',
		hooks: {
			'astro:build:done': async ({ dir, logger }) => {
				const root = fileURLToPath(dir);
				const entries = await readdir(root, { recursive: true, withFileTypes: true });
				const files = entries
					.filter((entry) => entry.isFile() && entry.name !== 'sw.js')
					.map((entry) => join(entry.parentPath, entry.name))
					.sort();

				const template = await readFile(new URL('./sw.template.js', import.meta.url), 'utf8');
				// The worker's own code counts too, so changing it starts a fresh cache.
				const hash = createHash('sha256').update(template);
				const urls = [];
				for (const file of files) {
					const url = '/' + relative(root, file).split(sep).join('/');
					hash.update(url).update(await readFile(file));
					urls.push(url.replace(/index\.html$/, ''));
				}

				const source = template
					.replace('__VERSION__', hash.digest('hex').slice(0, 12))
					.replace('__PRECACHE__', JSON.stringify(urls));
				await writeFile(join(root, 'sw.js'), source);
				logger.info(`sw.js precaches ${urls.length} files`);
			},
		},
	};
}
