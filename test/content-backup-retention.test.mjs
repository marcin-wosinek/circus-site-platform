import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, renameSync, rmSync, symlinkSync, unlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { backupFileName, createAttemptId, holdBackup, processBackups, releaseBackup, RETENTION_MS, withBackupLock } from '../scripts/lib/content-backup-retention.mjs';
import { createProductionBackup } from '../scripts/lib/content-production-backup.mjs';

const repositoryDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const siteId = 'example.test';
const completed = Date.parse('2026-03-10T12:00:00.000Z');
const eligibleAt = completed + 168 * 60 * 60 * 1000;
const sha256 = (value) => createHash('sha256').update(value).digest('hex');

function fixture(context) {
	const platformDir = realpathSync(mkdtempSync(join(tmpdir(), 'circus-backups-')));
	context.after(() => rmSync(platformDir, { recursive: true, force: true }));
	const root = join(platformDir, '.content-publish');
	const backups = join(root, 'backups', siteId);
	const journals = join(root, 'journals', siteId);
	mkdirSync(backups, { recursive: true });
	mkdirSync(journals, { recursive: true });

	function attempt(overrides = {}, { completedAt = completed, dump = 'dump' } = {}) {
		const attemptId = createAttemptId(new Date(completedAt - 60_000));
		const path = join(backups, backupFileName(attemptId));
		if (dump !== null) writeFileSync(path, dump);
		const journal = {
			schemaVersion: 2, siteId, attemptId, startedAt: new Date(completedAt - 60_000).toISOString(), completedAt: new Date(completedAt).toISOString(),
			backup: { path, sha256: sha256(dump ?? 'dump') }, items: { homepage: { phase: 'verified' } }, result: 'complete', ...overrides,
		};
		const journalPath = join(journals, `${attemptId}.json`);
		writeFileSync(journalPath, JSON.stringify(journal));
		return { attemptId, path, journalPath, journal };
	}
	const target = { platformDir, siteId };
	const processAll = (options = {}) => processBackups({ ...target, now: eligibleAt, ...options });
	return { platformDir, root, backups, journals, target, attempt, process: processAll };
}

function assertPreserved(f, backup, status, reason) {
	const results = f.process({ apply: true });
	const result = results.find(({ id }) => id === backup.attemptId);
	assert.equal(result.status, status, result.reason);
	assert.match(result.reason, reason);
	assert.ok(existsSync(backup.path));
}

test('a backup becomes eligible exactly 168 hours after completion, however old the dump is', (context) => {
	assert.equal(RETENTION_MS, 168 * 60 * 60 * 1000);
	const f = fixture(context);
	f.attempt({ startedAt: '2025-01-01T00:00:00.000Z' });
	assert.equal(f.process({ now: eligibleAt - 1 })[0].status, 'skipped');
	assert.equal(f.process({ now: eligibleAt })[0].status, 'eligible');
	assert.equal(f.process({ now: eligibleAt + 1 })[0].status, 'eligible');
});

test('one millisecond before the boundary, cleanup preserves the dump', (context) => {
	const f = fixture(context);
	const { path } = f.attempt();
	assert.match(f.process({ now: eligibleAt - 1, apply: true })[0].reason, /retained until 2026-03-17T12:00:00\.000Z/);
	assert.ok(existsSync(path));
});

test('preview never deletes, and cleanup keeps the journal', (context) => {
	const f = fixture(context);
	const { path, journalPath } = f.attempt();
	f.process();
	assert.ok(existsSync(path));
	assert.equal(f.process({ apply: true })[0].status, 'removed');
	assert.ok(!existsSync(path));
	assert.equal(JSON.parse(readFileSync(journalPath)).cleanup.removedAt, new Date(eligibleAt).toISOString());
	const [rerun] = f.process({ apply: true });
	assert.equal(rerun.status, 'missing');
	assert.match(rerun.reason, /removed by cleanup/);
});

for (const [name, overrides, reason] of [
	['running', { result: 'running', completedAt: null }, /did not complete \(running\)/],
	['failed', { result: 'failed' }, /did not complete \(failed\)/],
	['unverified', { items: { homepage: { phase: 'page' } } }, /every item as verified/],
	['itemless', { items: {} }, /every item as verified/],
	['undated', { completedAt: undefined }, /missing or invalid/],
	['malformed date', { completedAt: '2026-03-10' }, /missing or invalid/],
	['completed before it started', { startedAt: '2026-03-11T00:00:00.000Z' }, /missing or invalid/],
	['future-dated', { completedAt: '2099-01-01T00:00:00.000Z' }, /in the future/],
]) {
	test(`cleanup skips a backup whose attempt is ${name}`, (context) => {
		const f = fixture(context);
		assertPreserved(f, f.attempt(overrides), 'skipped', reason);
	});
}

for (const [name, overrides, reason] of [
	['another site', { siteId: 'other.test' }, /another site/],
	['another attempt', { attemptId: createAttemptId() }, /do not match/],
	['an unsupported version', { schemaVersion: 3 }, /unsupported version/],
	['no version', { schemaVersion: undefined }, /unsupported version/],
	['no backup record', { backup: 'dump.sql' }, /malformed backup/],
]) {
	test(`cleanup reports a failure for a journal with ${name}`, (context) => {
		const f = fixture(context);
		assertPreserved(f, f.attempt(overrides), 'failed', reason);
	});
}

test('cleanup reports a checksum mismatch and an unreadable journal', (context) => {
	const f = fixture(context);
	const changed = f.attempt();
	writeFileSync(changed.path, 'changed');
	const malformed = f.attempt();
	writeFileSync(malformed.journalPath, '{');
	assertPreserved(f, changed, 'failed', /checksum/);
	assertPreserved(f, malformed, 'failed', /unreadable/);
});

test('cleanup refuses paths outside the site backup directory', (context) => {
	const f = fixture(context);
	const outside = join(f.root, 'backups', 'keep.sql');
	writeFileSync(outside, 'dump');
	const traversal = f.attempt({ backup: { path: `${f.backups}/../keep.sql`, sha256: sha256('dump') } });
	assertPreserved(f, traversal, 'failed', /outside/);
	assert.ok(existsSync(outside));
});

test('cleanup refuses symlinked and nonregular dumps', (context) => {
	const f = fixture(context);
	const outside = join(f.platformDir, 'keep.sql');
	writeFileSync(outside, 'dump');
	const linked = f.attempt({}, { dump: null });
	symlinkSync(outside, linked.path);
	const directory = f.attempt({}, { dump: null });
	mkdirSync(directory.path);
	assertPreserved(f, linked, 'failed', /not a regular file/);
	assertPreserved(f, directory, 'failed', /not a regular file/);
	assert.ok(existsSync(outside));
});

test('cleanup refuses a symlinked backup directory', (context) => {
	const f = fixture(context);
	const { attemptId } = f.attempt();
	const moved = join(f.platformDir, 'elsewhere');
	renameSync(f.backups, moved);
	symlinkSync(moved, f.backups);
	assert.throws(() => f.process({ apply: true }), /real directory/);
	assert.ok(existsSync(join(moved, backupFileName(attemptId))));
});

test('cleanup refuses a dump referenced by two journals, including a legacy one', (context) => {
	const f = fixture(context);
	const backup = f.attempt();
	writeFileSync(join(f.journals, `${'a'.repeat(64)}.json`), JSON.stringify({ siteId, backup: backup.journal.backup, result: 'complete' }));
	assertPreserved(f, backup, 'failed', /more than one journal/);
});

test('legacy, untracked, and unrelated files are preserved and reported', (context) => {
	const f = fixture(context);
	const legacy = join(f.backups, 'production-2026-01-01T00-00-00-000Z-123.sql');
	const untracked = join(f.backups, 'manual.sql');
	const otherSite = join(f.root, 'backups', 'other.test', 'dump.sql');
	mkdirSync(dirname(otherSite));
	for (const path of [legacy, untracked, otherSite]) writeFileSync(path, 'dump');
	writeFileSync(join(f.journals, `${'a'.repeat(64)}.json`), JSON.stringify({ siteId, backup: { path: legacy, sha256: sha256('dump') }, result: 'complete' }));
	writeFileSync(join(f.journals, 'handwritten-note.json'), JSON.stringify({ title: 'Notes without a backup' }));
	const results = f.process({ apply: true });
	assert.deepEqual(results.map(({ status }) => status), ['skipped', 'untracked']);
	assert.match(results[0].reason, /legacy/);
	for (const path of [legacy, untracked, otherSite]) assert.ok(existsSync(path));
});

test('a no-op attempt has no backup to report and does not complete an earlier one', (context) => {
	const f = fixture(context);
	const failed = f.attempt({ result: 'failed', completedAt: null });
	f.attempt({ backup: null }, { dump: null });
	assert.equal(f.process().length, 1);
	assertPreserved(f, failed, 'skipped', /failed/);
});

test('a hold prevents deletion until released, without restarting the window', (context) => {
	const f = fixture(context);
	const backup = f.attempt();
	const hold = { ...f.target, attemptId: backup.attemptId, now: eligibleAt };
	assert.equal(holdBackup(hold), true);
	assert.equal(holdBackup(hold), false);
	assertPreserved(f, backup, 'skipped', /held/);
	assert.equal(releaseBackup(hold), true);
	assert.equal(releaseBackup(hold), false);
	assert.equal(f.process({ apply: true })[0].status, 'removed');
	assert.throws(() => holdBackup(hold), /no backup file/);
	assert.throws(() => holdBackup({ ...hold, attemptId: '../../x' }), /Invalid attempt ID/);
	assert.throws(() => releaseBackup({ ...hold, attemptId: createAttemptId() }), /no apply attempt/);
});

test('one failed deletion does not stop the others, and a rerun finishes the work', (context) => {
	const f = fixture(context);
	const stuck = f.attempt({}, { completedAt: completed - 2000 });
	const other = f.attempt({}, { completedAt: completed - 1000 });
	const removeFile = (path) => {
		if (path === stuck.path) throw new Error('EPERM');
		unlinkSync(path);
	};
	assert.deepEqual(f.process({ apply: true, removeFile }).map(({ status }) => status), ['failed', 'removed']);
	assert.ok(existsSync(stuck.path) && !existsSync(other.path));
	assert.deepEqual(f.process({ apply: true }).map(({ status }) => status), ['removed', 'missing']);
});

test('a dump deleted just before an interruption is a safe skip', (context) => {
	const f = fixture(context);
	unlinkSync(f.attempt({}, { completedAt: completed - 1000 }).path);
	f.attempt();
	assert.deepEqual(f.process({ apply: true }).map(({ status }) => status), ['missing', 'removed']);
});

test('the site lock excludes a second operation and is released on failure', (context) => {
	const f = fixture(context);
	const options = { ...f.target, operation: 'apply' };
	withBackupLock(options, () => assert.throws(() => withBackupLock(options, () => {}), /another backup operation/));
	assert.throws(() => withBackupLock(options, () => { throw new Error('boom'); }), /boom/);
	assert.equal(withBackupLock(options, () => 'ran'), 'ran');
});

test('creating a backup never replaces or deletes an existing dump', (context) => {
	const f = fixture(context);
	const { attemptId, path } = f.attempt();
	assert.throws(() => createProductionBackup({ ...f.target, attemptId, sshArgs: [], remotePath: '/srv/wp' }), { code: 'EEXIST' });
	assert.equal(readFileSync(path, 'utf8'), 'dump');
});

test('the command previews, holds, respects the lock, and cleans up safely', (context) => {
	const f = fixture(context);
	cpSync(join(repositoryDir, 'scripts'), join(f.platformDir, 'scripts'), { recursive: true });
	writeFileSync(join(f.platformDir, 'sites.json'), JSON.stringify({ sites: { [siteId]: { folder: `sites/${siteId}` } } }));
	const run = (...args) => {
		const result = spawnSync(process.execPath, [join(f.platformDir, 'scripts/content-backups.mjs'), ...args], { cwd: f.platformDir, encoding: 'utf8' });
		return { status: result.status, output: result.stdout + result.stderr };
	};
	const day = 24 * 60 * 60 * 1000;
	const old = f.attempt({}, { completedAt: Date.now() - 9 * day });
	const held = f.attempt({}, { completedAt: Date.now() - 8 * day });
	const recent = f.attempt({}, { completedAt: Date.now() - 6 * day });

	for (const args of [[], ['unknown.test'], [siteId, '--apply', '--hold', old.attemptId], [siteId, '--hold'], [siteId, '--force'], [siteId, 'extra']]) {
		assert.equal(run(...args).status, 1, args.join(' '));
	}
	const preview = run(siteId);
	assert.equal(preview.status, 0, preview.output);
	assert.match(preview.output, /2 eligible, 0 removed, 1 skipped/);
	assert.equal(readdirSync(f.backups).length, 3);

	assert.equal(run(siteId, '--hold', held.attemptId).status, 0);
	const lock = join(f.root, 'locks', `${siteId}.lock`);
	writeFileSync(lock, 'someone else');
	for (const args of [['--apply'], ['--hold', old.attemptId], ['--release', held.attemptId]]) {
		const locked = run(siteId, ...args);
		assert.equal(locked.status, 1);
		assert.match(locked.output, /another backup operation/);
	}
	assert.equal(readdirSync(f.backups).length, 3);
	assert.equal(readFileSync(lock, 'utf8'), 'someone else');
	unlinkSync(lock);

	const corrupt = f.attempt({}, { completedAt: Date.now() - 10 * day });
	writeFileSync(corrupt.path, 'changed');
	const cleanup = run(siteId, '--apply');
	assert.equal(cleanup.status, 1, cleanup.output);
	assert.match(cleanup.output, /0 eligible, 1 removed, 2 skipped, 0 missing, 0 untracked, 1 failed/);
	assert.ok(!existsSync(old.path) && existsSync(held.path) && existsSync(recent.path) && existsSync(corrupt.path));
	assert.ok(!existsSync(lock));

	writeFileSync(corrupt.path, 'dump');
	assert.equal(run(siteId, '--release', held.attemptId).status, 0);
	const rerun = run(siteId, '--apply');
	assert.equal(rerun.status, 0, rerun.output);
	assert.match(rerun.output, /2 removed, 1 skipped, 1 missing/);
	assert.ok(existsSync(recent.path));
});
