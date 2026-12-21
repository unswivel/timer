/** Minimal IndexedDB key-value store. */
const DB_NAME = 'unswivel-timer';
const STORE = 'state';

let connection: Promise<IDBDatabase> | undefined;

function open(): Promise<IDBDatabase> {
	connection ??= new Promise((resolve, reject) => {
		const request = indexedDB.open(DB_NAME, 1);
		request.onupgradeneeded = () => request.result.createObjectStore(STORE);
		request.onsuccess = () => resolve(request.result);
		request.onerror = () => reject(request.error);
	});
	return connection;
}

export async function get<T>(key: string): Promise<T | undefined> {
	const db = await open();
	return new Promise((resolve, reject) => {
		const request = db.transaction(STORE).objectStore(STORE).get(key);
		request.onsuccess = () => resolve(request.result);
		request.onerror = () => reject(request.error);
	});
}

export async function set<T>(key: string, value: T): Promise<void> {
	const db = await open();
	return new Promise((resolve, reject) => {
		const transaction = db.transaction(STORE, 'readwrite');
		transaction.objectStore(STORE).put(value, key);
		// Commit now, so a reload right after a tap does not drop the write.
		transaction.commit();
		transaction.oncomplete = () => resolve();
		transaction.onabort = () => reject(transaction.error);
	});
}

/** All values whose key starts with `prefix`. */
export async function list<T>(prefix: string): Promise<T[]> {
	const db = await open();
	return new Promise((resolve, reject) => {
		const range = IDBKeyRange.bound(prefix, prefix + '￿');
		const request = db.transaction(STORE).objectStore(STORE).getAll(range);
		request.onsuccess = () => resolve(request.result);
		request.onerror = () => reject(request.error);
	});
}

/** Stores and deletes in a single transaction: all of it happens, or none. */
export async function write(entries: [string, unknown][], deletions: string[] = []): Promise<void> {
	const db = await open();
	return new Promise((resolve, reject) => {
		const transaction = db.transaction(STORE, 'readwrite');
		const store = transaction.objectStore(STORE);
		for (const [key, value] of entries) store.put(value, key);
		for (const key of deletions) store.delete(key);
		transaction.commit();
		transaction.oncomplete = () => resolve();
		transaction.onabort = () => reject(transaction.error);
	});
}

/**
 * Reads `keys` and writes back what `change` returns, in one transaction, so two
 * tabs cannot both act on the same old values. `change` must be synchronous.
 */
export async function transact(keys: string[], change: (values: unknown[]) => [string, unknown][]): Promise<void> {
	const db = await open();
	return new Promise((resolve, reject) => {
		const transaction = db.transaction(STORE, 'readwrite');
		const store = transaction.objectStore(STORE);
		const requests = keys.map((key) => store.get(key));
		// Requests succeed in order, so by the last one every value is in.
		requests.at(-1)!.onsuccess = () => {
			for (const [key, value] of change(requests.map((request) => request.result))) store.put(value, key);
			// As in set(): do not let leaving the page drop the write.
			transaction.commit();
		};
		transaction.oncomplete = () => resolve();
		transaction.onabort = () => reject(transaction.error);
	});
}
