/** Light swatches (white, sail) get a border so they don't vanish on light backgrounds. */
export function isLightHex(hex: string): boolean {
	const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
	if (!m) return false;
	const n = Number.parseInt(m[1], 16);
	const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => {
		const s = c / 255;
		return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
	});
	return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.7;
}

/** One slice of a mixed swatch: a color and its share of the circle, in percent. */
export interface SwatchSegment {
	hex: string;
	share: number;
}

/** A swatch's fill: a plain color, or a pie of segments (a custom design) as a conic gradient. */
export function swatchFill(hex: string, segments?: SwatchSegment[]): string {
	if (!segments?.length) return `background-color: ${hex}`;
	const total = segments.reduce((t, s) => t + s.share, 0) || 1;
	let at = 0;
	const stops = segments.map((s) => {
		const from = at;
		at += (s.share / total) * 100;
		return `${s.hex} ${from.toFixed(2)}% ${at.toFixed(2)}%`;
	});
	return `background-image: conic-gradient(${stops.join(', ')})`;
}
