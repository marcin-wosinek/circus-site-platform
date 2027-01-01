import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { access } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { capture } from './screenshot.mjs';

export function layoutsFor(labels) {
  return ['mobile', 'desktop'].filter(layout => labels.some(label => label.name === 'ui-' + layout));
}

function gh(args, options = {}) {
  return execFileSync('gh', args, { encoding: 'utf8', ...options });
}

export async function attach(repo, pr, directory, page, layouts, run = gh) {
  const readBody = () => run(['pr', 'view', pr, '-R', repo, '--json', 'body', '--jq', '.body']);
  let body = readBody();
  const files = [];
  const rows = [];
  for (const layout of layouts) {
    const cells = [];
    for (const phase of ['before', 'after']) {
      const file = phase + '-' + page + '-' + layout + '.png';
      await access(resolve(directory, file));
      files.push(file);
      cells.push('![' + file + '](./' + file + ')');
    }
    rows.push('| ' + layout + ' | ' + cells.join(' | ') + ' |');
  }

  const marker = '<!-- screenshots:' + page + ' -->';
  if (!body.includes(marker)) {
    body = [body.trimEnd(), '', marker, '### Screenshots', '', '| Layout | Before | After |',
      '| --- | --- | --- |', ...rows, ''].join('\n');
  }
  // Retry only unresolved placeholders after a partial GitHub upload.
  const pending = files.filter(file => body.includes('](./' + file + ')'));
  if (pending.length) {
    run(['issue', 'edit', pr, '-R', repo, '--body-file', '-',
      ...pending.flatMap(file => ['--attach', './' + file])], { cwd: directory, input: body });
  }
  const updated = readBody();
  for (const file of files) {
    const prefix = '![' + file + '](';
    const url = updated.split(prefix)[1]?.split(')')[0];
    if (!/^https:\/\/github\.com\/user-attachments\/(assets|files)\/[\w-]+$/.test(url)) {
      throw Error('Missing GitHub attachment for ' + file);
    }
    const response = await fetch(url, { method: 'HEAD', signal: AbortSignal.timeout(15000) });
    if (!response.ok) throw Error(file + ' returned HTTP ' + response.status);
  }
  console.log('Verified screenshots on PR #' + pr);
}

async function main([action, repo, issue, address, pr, ...extra]) {
  const url = URL.canParse(address) && new URL(address);
  if (!['before', 'after', 'attach'].includes(action) || !/^[\w.-]+\/[\w.-]+$/.test(repo) ||
      !/^[1-9]\d*$/.test(issue) || !['http:', 'https:'].includes(url.protocol) ||
      (action === 'attach' ? !/^[1-9]\d*$/.test(pr) : pr !== undefined) || extra.length) {
    throw Error('Usage: screenshot:pr -- before|after|attach owner/repo issue URL [PR-number]');
  }
  const labels = JSON.parse(gh(['issue', 'view', issue, '-R', repo, '--json', 'labels'])).labels;
  const layouts = layoutsFor(labels);
  if (!layouts.length) return console.log('No UI labels. Skipping screenshots.');

  const page = createHash('sha256').update(url.href).digest('hex').slice(0, 12);
  const directory = resolve('artifacts/screenshots/pr', repo, issue, page);
  if (action === 'attach') {
    await attach(repo, pr, directory, page, layouts);
  } else {
    await capture(url, directory, layouts, action + '-' + page + '-');
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2)).catch(error => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
