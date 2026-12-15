import sharp from 'sharp';

export const photoFormats = Object.freeze(['avif', 'jpeg', 'png', 'webp']);

/** Resize and encode an image Buffer, returning Sharp's { data, info } result. */
export async function manipulatePhoto(input, {
	width,
	height,
	format = 'webp',
	quality,
} = {}) {
	if (!Buffer.isBuffer(input) || input.length === 0) {
		throw new TypeError('Expected a non-empty image Buffer.');
	}
	if (!photoFormats.includes(format)) {
		throw new RangeError(`Format must be one of ${photoFormats.join(', ')}.`);
	}
	for (const [name, value] of Object.entries({ width, height })) {
		if (value !== undefined && (!Number.isSafeInteger(value) || value < 1)) {
			throw new RangeError(`${name} must be a positive integer.`);
		}
	}
	if (quality !== undefined) {
		if (format === 'png') {
			throw new RangeError('Quality is supported for AVIF, JPEG, and WebP.');
		}
		if (!Number.isInteger(quality) || quality < 1 || quality > 100) {
			throw new RangeError('Quality must be an integer from 1 to 100.');
		}
	}
	if (width === undefined && height === undefined) {
		width = 1600;
		height = 1600;
	}

	const encoderOptions = format === 'png' ? {} : { quality: quality ?? 80 };
	return sharp(input)
		.autoOrient()
		.resize({ width, height, fit: 'inside', withoutEnlargement: true })
		.toFormat(format, encoderOptions)
		.toBuffer({ resolveWithObject: true });
}
