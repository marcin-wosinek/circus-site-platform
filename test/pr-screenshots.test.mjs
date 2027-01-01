import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { attach, layoutsFor } from '../scripts/pr-screenshots.mjs';

test('only labeled layouts require evidence', () => {
  const mobile = { name: 'ui-mobile' };
  const desktop = { name: 'ui-desktop' };
  assert.deepEqual(layoutsFor([{ name: 'site' }]), []);
  assert.deepEqual(layoutsFor([mobile]), ['mobile']);
  assert.deepEqual(layoutsFor([desktop]), ['desktop']);
  assert.deepEqual(layoutsFor([desktop, mobile]), ['mobile', 'desktop']);
});

test('PR comparisons require pairs, preserve prose and retry partial uploads', async t => {
  const directory = await mkdtemp(join(tmpdir(), 'screens-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  t.mock.method(globalThis, 'fetch', async () => ({ ok: true }));
  let body = 'Closes #1';
  const uploads = [];
  function run(args, options) {
    if (args[0] === 'pr') return body;
    assert.equal(options.cwd, directory);
    const files = args.filter(arg => arg.endsWith('.png'));
    uploads.push(files);
    body = options.input.replace(files[0], 'https://github.com/user-attachments/assets/abc');
    if (uploads.length === 1) throw Error('partial');
  }
  const publish = () => attach('owner/repo', '2', directory, 'home', ['mobile'], run);
  await writeFile(join(directory, 'before-home-mobile.png'), '');
  await assert.rejects(publish, /ENOENT/);
  await writeFile(join(directory, 'after-home-mobile.png'), '');
  await assert.rejects(publish, /partial/);
  await publish();
  await publish();
  assert.deepEqual(uploads, [['./before-home-mobile.png', './after-home-mobile.png'], ['./after-home-mobile.png']]);
  assert.match(body, /^Closes #1/);
  assert.equal(body.match(/### Screenshots/g).length, 1);
  assert.doesNotMatch(body, /desktop/);
});
