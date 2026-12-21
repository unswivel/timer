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
