import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { manipulatePhoto } from '../scripts/lib/photo.mjs';

const cli = fileURLToPath(new URL('../scripts/photo.mjs', import.meta.url));

function image(width, height) {
	return sharp({ create: { width, height, channels: 3, background: '#347abc' } });
}

test('photo processor applies EXIF orientation before resizing and strips metadata', async () => {
	const input = await image(120, 60).jpeg().withMetadata({ orientation: 6 }).toBuffer();
	const { data, info } = await manipulatePhoto(input, { height: 40 });
	assert.equal(info.format, 'webp');
	assert.deepEqual([info.width, info.height], [20, 40]);
	assert.equal((await sharp(data).metadata()).exif, undefined);
});

test('photo processor defaults to a 1600 px bounding box and avoids enlargement', async () => {
	const input = await image(1000, 2000).png().toBuffer();
	const resized = await manipulatePhoto(input);
	assert.deepEqual([resized.info.width, resized.info.height], [800, 1600]);

	const small = await image(12, 8).png().toBuffer();
	for (const format of ['avif', 'jpeg', 'png', 'webp']) {
		const { data, info } = await manipulatePhoto(small, { format });
		assert.deepEqual([info.width, info.height], [12, 8]);
		const metadata = await sharp(data).metadata();
		assert.equal(metadata.format, format === 'avif' ? 'heif' : format);
	}
});

test('photo processor rejects invalid settings and unreadable bytes', async () => {
	const input = await image(12, 8).png().toBuffer();
	await assert.rejects(manipulatePhoto(input, { width: 0 }), /positive integer/);
	await assert.rejects(manipulatePhoto(input, { quality: 101 }), /1 to 100/);
	await assert.rejects(manipulatePhoto(input, { format: 'png', quality: 80 }), /Quality is supported/);
	await assert.rejects(manipulatePhoto(input, { format: 'svg' }), /Format must be/);
	await assert.rejects(manipulatePhoto(Buffer.from('invalid image')), /unsupported image format/i);
});

test('photo CLI uses the output extension and protects existing files', async (context) => {
	const directory = await mkdtemp(join(tmpdir(), 'circus-photo-'));
	context.after(() => rm(directory, { recursive: true, force: true }));
	const source = join(directory, 'input.png');
	const destination = join(directory, 'output.jpg');
	await writeFile(source, await image(120, 60).png().toBuffer());

	const args = [cli, source, destination, '--width', '40', '--quality', '75'];
	const converted = spawnSync(process.execPath, args, { encoding: 'utf8' });
	assert.equal(converted.status, 0, converted.stderr);
	assert.match(converted.stdout, /40 × 20/);
	const output = await readFile(destination);
	assert.equal((await sharp(output).metadata()).format, 'jpeg');

	const repeated = spawnSync(process.execPath, args, { encoding: 'utf8' });
	assert.equal(repeated.status, 1);
	assert.match(repeated.stderr, /EEXIST/);
	assert.deepEqual(await readFile(destination), output);
});
