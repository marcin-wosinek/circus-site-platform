import { createHash, randomUUID } from 'node:crypto';
import { closeSync, constants, fstatSync, lstatSync, mkdirSync, openSync, readFileSync, readSync, readdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { basename, dirname, resolve } from 'node:path';
import { CliError } from './cli-error.mjs';
import { writeJsonFileAtomic } from './json-file.mjs';
import { parseJsonNoDuplicateKeys } from './strict-json.mjs';

export const JOURNAL_SCHEMA_VERSION = 2;
export const RETENTION_MS = 168 * 60 * 60 * 1000;

const ATTEMPT_ID = /^\d{4}-\d{2}-\d{2}T\d{2}-\d{2}-\d{2}-\d{3}Z-[a-f0-9]{8}$/;
const SHA256 = /^[a-f0-9]{64}$/;

export function createAttemptId(now = new Date()) {
	return `${now.toISOString().replaceAll(/[:.]/g, '-')}-${randomUUID().slice(0, 8)}`;
}

export const isAttemptId = (value) => typeof value === 'string' && ATTEMPT_ID.test(value);

export function assertAttemptId(attemptId) {
	if (!isAttemptId(attemptId)) {
		throw new CliError(`Invalid attempt ID: ${attemptId}. Backups without an attempt ID are always preserved and need no hold.`);
	}
	return attemptId;
}

export function backupFileName(attemptId) {
	return `production-${assertAttemptId(attemptId)}.sql`;
}

function lstatOrNull(path) {
	return lstatSync(path, { throwIfNoEntry: false }) ?? null;
}

// Resolves the per-site state directories, refusing symlinks at every level so
// cleanup can never be redirected outside this checkout.
export function siteStateDirs(platformDir, siteId) {
	const root = resolve(platformDir, '.content-publish');
	const dirs = {};
	for (const name of ['backups', 'journals', 'holds']) {
		dirs[name] = resolve(root, name, siteId);
		for (const path of [root, resolve(root, name), dirs[name]]) {
			const stat = lstatOrNull(path);
			if (stat && !stat.isDirectory()) throw new CliError(`${siteId}: expected a real directory at ${path}.`);
		}
	}
	return dirs;
}

function listDirectory(path) {
	return lstatOrNull(path) ? readdirSync(path, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1)) : [];
}

function loadJournals(journalsDir) {
	return listDirectory(journalsDir).filter((entry) => entry.name.endsWith('.json')).map((entry) => {
		const id = entry.name.slice(0, -'.json'.length);
		const path = resolve(journalsDir, entry.name);
		if (!entry.isFile()) return { id, path, error: 'journal is not a regular file' };
		try {
			const journal = parseJsonNoDuplicateKeys(readFileSync(path, 'utf8'), { label: 'apply journal' });
			if (journal === null || typeof journal !== 'object' || Array.isArray(journal)) throw new Error('Journal is not an object.');
			return { id, path, journal };
		} catch (error) {
			return { id, path, error: `journal is unreadable: ${error.message}` };
		}
	});
}

function referencedPath({ journal }) {
	return typeof journal?.backup?.path === 'string' ? resolve(journal.backup.path) : null;
}

// Case-insensitive filesystems treat differently cased names as one file.
const pathKey = (path) => path.toLowerCase();

function parseUtcTimestamp(value) {
	if (typeof value !== 'string') return null;
	const time = Date.parse(value);
	return Number.isFinite(time) && new Date(time).toISOString() === value ? time : null;
}

function hashRegularFile(path) {
	const fd = openSync(path, constants.O_RDONLY | constants.O_NOFOLLOW);
	try {
		if (!fstatSync(fd).isFile()) throw new Error('not a regular file');
		const hash = createHash('sha256');
		const buffer = Buffer.allocUnsafe(1024 * 1024);
		for (let size; (size = readSync(fd, buffer)) > 0;) hash.update(buffer.subarray(0, size));
		return hash.digest('hex');
	} finally { closeSync(fd); }
}

const isHeld = (dirs, attemptId) => lstatOrNull(resolve(dirs.holds, `${attemptId}.json`)) !== null;

function evaluateJournal(record, { siteId, dirs, now, references }) {
	const { id, journal, error } = record;
	const result = (status, reason, file = null) => ({ status, id, file, reason });
	if (error) return result('failed', error);
	if (journal.backup === null) return null; // The attempt never needed a dump.
	const path = referencedPath(record);
	// Older plan-named journals and handwritten notes: never eligible, so they
	// only need reporting when they point at a dump.
	if (journal.schemaVersion === undefined && !isAttemptId(id)) {
		if (!path) return null;
		return lstatOrNull(path)
			? result('skipped', 'legacy journal has no recorded completion time', basename(path))
			: result('missing', 'dump is already absent', basename(path));
	}
	if (!path) return result('failed', 'journal has a malformed backup record');
	const file = basename(path);
	if (journal.siteId !== siteId) return result('failed', `journal belongs to another site (${journal.siteId})`, file);
	if (dirname(path) !== dirs.backups) return result('failed', 'backup path is outside this site\'s backup directory', file);
	if (references.get(pathKey(path)) > 1) return result('failed', 'backup is referenced by more than one journal', file);

	if (journal.schemaVersion !== JOURNAL_SCHEMA_VERSION) return result('failed', 'journal has an unsupported version', file);
	if (journal.attemptId !== id || !isAttemptId(id) || file !== backupFileName(id)) return result('failed', 'journal, attempt, and backup names do not match', file);
	if (!SHA256.test(journal.backup.sha256)) return result('failed', 'journal has no valid backup checksum', file);

	const stat = lstatOrNull(path);
	if (!stat) return result('missing', journal.cleanup?.removedAt ? `removed by cleanup at ${journal.cleanup.removedAt}` : 'dump is already absent', file);
	if (!stat.isFile()) return result('failed', 'backup is not a regular file', file);
	if (isHeld(dirs, id)) return result('skipped', 'held for recovery', file);
	if (journal.result !== 'complete') return result('skipped', `attempt did not complete (${journal.result})`, file);
	const items = Object.values(journal.items ?? {});
	if (!items.length || items.some((item) => item?.phase !== 'verified')) return result('skipped', 'journal does not show every item as verified', file);
	const startedAt = parseUtcTimestamp(journal.startedAt);
	const completedAt = parseUtcTimestamp(journal.completedAt);
	if (startedAt === null || completedAt === null || completedAt < startedAt) return result('skipped', 'completion time is missing or invalid', file);
	if (completedAt > now) return result('skipped', 'completion time is in the future', file);
	const eligibleAt = completedAt + RETENTION_MS;
	if (now < eligibleAt) return result('skipped', `retained until ${new Date(eligibleAt).toISOString()}`, file);
	if (hashRegularFile(path) !== journal.backup.sha256) return result('failed', 'checksum does not match the journal', file);
	return result('eligible', `completed ${journal.completedAt}`, file);
}

function evaluateSafely(record, context) {
	try {
		return evaluateJournal(record, context);
	} catch (error) {
		return { status: 'failed', id: record.id, file: null, reason: `could not evaluate backup: ${error.message}` };
	}
}

// Read-only. With `apply`, removes each eligible dump right after evaluating
// it; callers must then hold the site lock.
export function processBackups({ platformDir, siteId, now, apply = false, removeFile = unlinkSync }) {
	const dirs = siteStateDirs(platformDir, siteId);
	const records = loadJournals(dirs.journals);
	const references = new Map();
	for (const record of records) {
		const path = referencedPath(record);
		if (path) references.set(pathKey(path), (references.get(pathKey(path)) ?? 0) + 1);
	}

	const results = [];
	for (const record of records) {
		const result = evaluateSafely(record, { siteId, dirs, now, references });
		if (!result) continue;
		if (apply && result.status === 'eligible') Object.assign(result, removeBackup({ record, dirs, now, removeFile }));
		results.push(result);
	}
	for (const entry of listDirectory(dirs.backups)) {
		if (references.has(pathKey(resolve(dirs.backups, entry.name)))) continue;
		results.push({ status: 'untracked', id: null, file: entry.name, reason: 'no journal references this file; review it manually' });
	}
	return results;
}

function removeBackup({ record, dirs, now, removeFile }) {
	try {
		removeFile(resolve(dirs.backups, backupFileName(record.id)));
	} catch (error) {
		return { status: 'failed', reason: `could not delete backup: ${error.message}` };
	}
	try {
		writeJsonFileAtomic(record.path, { ...record.journal, cleanup: { removedAt: new Date(now).toISOString() } }, { mode: 0o600 });
	} catch (error) {
		return { status: 'failed', reason: `backup deleted, but its journal could not be updated: ${error.message}` };
	}
	return { status: 'removed' };
}

// Holds live outside the journal because a running apply rewrites its journal
// from memory and would silently drop one.
export function holdBackup({ platformDir, siteId, attemptId, now }) {
	assertAttemptId(attemptId);
	const dirs = siteStateDirs(platformDir, siteId);
	const journalPath = resolve(dirs.journals, `${attemptId}.json`);
	if (!lstatOrNull(journalPath)) throw new CliError(`${siteId}: no apply attempt ${attemptId}.`);
	if (!lstatOrNull(resolve(dirs.backups, backupFileName(attemptId)))) throw new CliError(`${siteId}: attempt ${attemptId} has no backup file to hold.`);
	if (isHeld(dirs, attemptId)) return false;
	mkdirSync(dirs.holds, { recursive: true, mode: 0o700 });
	writeJsonFileAtomic(resolve(dirs.holds, `${attemptId}.json`), { siteId, attemptId, heldAt: new Date(now).toISOString() }, { mode: 0o600 });
	return true;
}

export function releaseBackup({ platformDir, siteId, attemptId }) {
	assertAttemptId(attemptId);
	const dirs = siteStateDirs(platformDir, siteId);
	if (isHeld(dirs, attemptId)) {
		unlinkSync(resolve(dirs.holds, `${attemptId}.json`));
		return true;
	}
	if (!lstatOrNull(resolve(dirs.journals, `${attemptId}.json`))) throw new CliError(`${siteId}: no apply attempt ${attemptId}.`);
	return false;
}

// Serializes hold changes and deletion. A leftover lock is never broken
// automatically: its owner may still be deleting files.
export function withBackupLock({ platformDir, siteId, operation }, callback) {
	siteStateDirs(platformDir, siteId);
	const dir = resolve(platformDir, '.content-publish', 'locks');
	const path = resolve(dir, `${siteId}.lock`);
	const owner = `${JSON.stringify({ pid: process.pid, operation, startedAt: new Date().toISOString(), token: randomUUID() })}\n`;
	mkdirSync(dir, { recursive: true, mode: 0o700 });
	try {
		writeFileSync(path, owner, { flag: 'wx', mode: 0o600 });
	} catch (error) {
		if (error.code !== 'EEXIST') throw error;
		throw new CliError(`${siteId}: another backup operation holds ${path}. If its process is no longer running, see docs/publish-content.md#interrupted-cleanup.`);
	}
	try {
		return callback();
	} finally {
		if (lstatOrNull(path)?.isFile() && readFileSync(path, 'utf8') === owner) unlinkSync(path);
	}
}
