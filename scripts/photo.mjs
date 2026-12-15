import { link, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, extname, join } from 'node:path';
import { parseArgs } from 'node:util';
import { manipulatePhoto, photoFormats } from './lib/photo.mjs';
import { runCli } from './lib/run-cli.mjs';

const usage = `Usage: npm run photo -- <input> <output> [--width <pixels>] [--height <pixels>] [--quality <1-100>]

Output formats: .avif, .jpg, .jpeg, .png, .webp
Default bounds: 1600 × 1600. Supply one bound to limit only that axis.
Default quality: 80 for AVIF, JPEG, and WebP.
`;

await runCli(async () => {
	const { values, positionals } = parseArgs({
		allowPositionals: true,
		options: {
			help: { type: 'boolean', short: 'h' },
			width: { type: 'string' },
			height: { type: 'string' },
			quality: { type: 'string' },
		},
	});
	if (values.help) {
		process.stdout.write(usage);
		return;
	}
	if (positionals.length !== 2) {
		throw new Error(usage.trimEnd());
	}

	const [inputPath, outputPath] = positionals;
	const extension = extname(outputPath).slice(1).toLowerCase();
	const format = extension === 'jpg' ? 'jpeg' : extension;
	if (!photoFormats.includes(format)) {
		throw new Error(`Unsupported output extension for ${outputPath}. Run with --help for supported formats.`);
	}

	const input = await readFile(inputPath);
	const { data, info } = await manipulatePhoto(input, {
		format,
		width: values.width === undefined ? undefined : Number(values.width),
		height: values.height === undefined ? undefined : Number(values.height),
		quality: values.quality === undefined ? undefined : Number(values.quality),
	});
	// Publish only after the complete file has been written. A hard link also
	// prevents a concurrent invocation from replacing an existing output.
	const directory = await mkdtemp(join(dirname(outputPath), '.photo-'));
	try {
		const temporaryPath = join(directory, 'output');
		await writeFile(temporaryPath, data);
		await link(temporaryPath, outputPath);
	} finally {
		await rm(directory, { recursive: true, force: true });
	}
	console.log(`${outputPath} (${info.width} × ${info.height}, ${input.length} → ${data.length} bytes)`);
});
