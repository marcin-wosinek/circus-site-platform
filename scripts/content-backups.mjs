#!/usr/bin/env node
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CliError } from './lib/cli-error.mjs';
import { holdBackup, isAttemptId, processBackups, releaseBackup, withBackupLock } from './lib/content-backup-retention.mjs';
import { runCli } from './lib/run-cli.mjs';
import { loadSiteRegistry, resolveRegisteredSite } from './lib/site-registry.mjs';

const platformDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const USAGE = 'Usage: npm run content:backups -- <site-id> [--apply | --hold <attempt-id> | --release <attempt-id>]';

function parseArgs(argv) {
	const options = { siteId: null, operation: 'preview', attemptId: null };
	for (let index = 0; index < argv.length; index += 1) {
		const arg = argv[index];
		if (['--apply', '--hold', '--release'].includes(arg)) {
			if (options.operation !== 'preview') throw new CliError(`Pass only one of --apply, --hold, and --release.\n${USAGE}`);
			options.operation = arg.slice(2);
			if (arg !== '--apply') {
				index += 1;
				options.attemptId = argv[index];
				if (!options.attemptId || options.attemptId.startsWith('-')) throw new CliError(`${arg} requires an attempt ID.\n${USAGE}`);
			}
		} else if (arg.startsWith('-') || options.siteId) {
			throw new CliError(`Unexpected argument: ${arg}\n${USAGE}`);
		} else {
			options.siteId = arg;
		}
	}
	if (!options.siteId) throw new CliError(`Pass a registered site ID.\n${USAGE}`);
	return options;
}

function printReport(results) {
	for (const { status, id, file, reason } of results) {
		console.log(`${status}: ${file ?? '(no backup file)'}${id ? ` [${isAttemptId(id) ? 'attempt' : 'journal'} ${id}]` : ''} - ${reason}`);
	}
	const counts = {};
	for (const { status } of results) counts[status] = (counts[status] ?? 0) + 1;
	const summary = ['eligible', 'removed', 'skipped', 'missing', 'untracked', 'failed'].map((status) => `${counts[status] ?? 0} ${status}`);
	console.log(`Total: ${summary.join(', ')}.`);
	if (counts.failed) process.exitCode = 1;
}

await runCli(() => {
	const { siteId, operation, attemptId } = parseArgs(process.argv.slice(2));
	resolveRegisteredSite(loadSiteRegistry(platformDir), siteId, platformDir);
	const target = { platformDir, siteId };

	if (operation === 'preview') {
		console.log(`Preview of local backups for ${siteId}; nothing is deleted.`);
		const results = processBackups({ ...target, now: Date.now() });
		printReport(results);
		if (results.some(({ status }) => status === 'eligible')) console.log(`To delete the eligible backups: npm run content:backups -- ${siteId} --apply`);
		return;
	}
	withBackupLock({ ...target, operation }, () => {
		if (operation === 'apply') {
			console.log(`Deleting eligible local backups for ${siteId}; production is not contacted.`);
			printReport(processBackups({ ...target, now: Date.now(), apply: true }));
		} else if (operation === 'hold') {
			console.log(`${siteId}: attempt ${attemptId} ${holdBackup({ ...target, attemptId, now: Date.now() }) ? 'is now held' : 'was already held'}.`);
		} else {
			console.log(`${siteId}: attempt ${attemptId} ${releaseBackup({ ...target, attemptId }) ? 'is released' : 'was not held'}. Its original completion time still applies.`);
		}
	});
});
