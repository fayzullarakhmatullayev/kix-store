/**
 * The customizer's shoe palette and design code (plan 12). Shoe color data, not UI styling.
 *
 * APPEND-ONLY: an entry's position is its character in every design code ever put on an order,
 * so never reorder, remove or recolor an entry; add new colors at the end (62 at most).
 * Entries 0–36 are every color in the catalog's colorway presets (models/specs), so each colorway
 * starts exactly as designed; 37+ are extra classics.
 *
 * Design code: "KX-" + one character per zone in ZONE_ORDER, "-" for a zone the model doesn't
 * have. Example: KX-ut-- = upper Navy (u = 30), sole Gum (t = 29), no laces, no accent.
 */
export interface PaletteColor {
	name: string;
	hex: string;
}

export const PALETTE: readonly PaletteColor[] = [
	{ name: 'Cloud White', hex: '#F4F4F1' }, // 0
	{ name: 'Coral Glow', hex: '#F08A7E' },
	{ name: 'Team Red', hex: '#B3202A' },
	{ name: 'Court White', hex: '#F4F4F2' },
	{ name: 'Black', hex: '#1F1F1F' },
	{ name: 'Sail', hex: '#EDE6D6' }, // 5
	{ name: 'Blaze', hex: '#F2561D' },
	{ name: 'Carbon', hex: '#1C1C1C' },
	{ name: 'Stone', hex: '#A39A8B' },
	{ name: 'Dark Stone', hex: '#8C8476' },
	{ name: 'Sage', hex: '#A9C2A4' }, // 10
	{ name: 'Chalk', hex: '#F5F5F2' },
	{ name: 'Royal Purple', hex: '#4330A0' },
	{ name: 'Sky Blue', hex: '#6DB3E3' },
	{ name: 'Night', hex: '#151515' },
	{ name: 'Grape', hex: '#5B2A86' }, // 15
	{ name: 'Petal Pink', hex: '#E9B8C2' },
	{ name: 'Blush', hex: '#EEC9D0' },
	{ name: 'Graphite', hex: '#4A4D52' },
	{ name: 'Slate', hex: '#3A3D42' },
	{ name: 'Ocean Blue', hex: '#4C8BA0' }, // 20
	{ name: 'Wheat', hex: '#C99242' },
	{ name: 'Tan', hex: '#B57A3F' },
	{ name: 'Mocha', hex: '#7A5238' },
	{ name: 'Chocolate', hex: '#6E4B34' },
	{ name: 'Berry', hex: '#A3194F' }, // 25
	{ name: 'Pink Foam', hex: '#EC5FA0' },
	{ name: 'Burgundy', hex: '#6B1F2E' },
	{ name: 'Forest', hex: '#4F6B45' },
	{ name: 'Gum', hex: '#B5652E' },
	{ name: 'Navy', hex: '#262D52' }, // 30
	{ name: 'Sky', hex: '#5AA9E0' },
	{ name: 'Silver White', hex: '#F2F3F5' },
	{ name: 'Silver', hex: '#C5CAD1' },
	{ name: 'Lavender', hex: '#B9A8DE' },
	{ name: 'Lavender Mist', hex: '#CBBFE6' }, // 35
	{ name: 'Lilac', hex: '#C9BBE8' },
	{ name: 'Volt', hex: '#D7F205' },
	{ name: 'Emerald', hex: '#1E7F5C' },
	{ name: 'Teal', hex: '#0F6E7A' },
	{ name: 'Gold', hex: '#F2C230' }, // 40
	{ name: 'Orange', hex: '#F28C28' },
	{ name: 'Cream', hex: '#E8D9B5' },
	{ name: 'Cornflower', hex: '#7FA7D9' },
	{ name: 'Cobalt', hex: '#1E4FA0' },
	{ name: 'Cool Grey', hex: '#8A8D91' }, // 45
	{ name: 'Light Grey', hex: '#D9DADB' },
	{ name: 'Crimson', hex: '#C2262E' },
];

const ALPHABET = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
/** Every zone a model can have, in design-code order. */
export const ZONE_ORDER = ['upper', 'sole', 'laces', 'accent'] as const;
export const ZONE_LABELS: Record<string, string> = { upper: 'Upper', sole: 'Sole', laces: 'Laces', accent: 'Accent' };

export type DesignZones = Record<string, string>;

const index = new Map(PALETTE.map((c, i) => [c.hex.toUpperCase(), i]));
export const paletteColor = (hex: string): PaletteColor | null => PALETTE[index.get(hex.toUpperCase()) ?? -1] ?? null;

/** The design code for zone colors on a model with `modelZones`; null when a color isn't in the palette. */
export function encodeDesign(zones: DesignZones, modelZones: readonly string[]): string | null {
	let out = 'KX-';
	for (const zone of ZONE_ORDER) {
		if (!modelZones.includes(zone)) {
			out += '-';
			continue;
		}
		const i = index.get((zones[zone] ?? '').toUpperCase());
		if (i === undefined) return null;
		out += ALPHABET[i];
	}
	return out;
}

/** Zone colors from a design code, for a model with `modelZones`; null when the code doesn't fit it. */
export function decodeDesign(code: string, modelZones: readonly string[]): DesignZones | null {
	if (!/^KX-[0-9a-zA-Z-]{4}$/.test(code)) return null;
	const zones: DesignZones = {};
	for (const [n, zone] of ZONE_ORDER.entries()) {
		const ch = code[3 + n];
		const has = modelZones.includes(zone);
		if (ch === '-') {
			if (has) return null;
			continue;
		}
		if (!has) return null;
		const color = PALETTE[ALPHABET.indexOf(ch)];
		if (!color) return null;
		zones[zone] = color.hex;
	}
	return zones;
}

function hue(hex: string): { h: number; c: number; l: number } {
	const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
	const max = Math.max(r, g, b);
	const min = Math.min(r, g, b);
	const l = (max + min) / 2;
	const d = max - min;
	let h = 0;
	if (d) h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
	return { h: (h * 60 + 360) % 360, c: d, l };
}

/** The palette for one shoe: its own colorway colors first, then neutrals light to dark, then by hue. */
export function paletteFor(first: readonly string[]): PaletteColor[] {
	const own = [...new Set(first.map((h) => h.toUpperCase()))].map(paletteColor).filter((c): c is PaletteColor => !!c);
	const ownSet = new Set(own.map((c) => c.hex));
	const rest = PALETTE.filter((c) => !ownSet.has(c.hex));
	// Neutral = low chroma (HSL saturation calls near-whites colorful).
	const neutral = (c: PaletteColor) => hue(c.hex).c < 0.1;
	const neutrals = rest.filter(neutral).sort((a, b) => hue(b.hex).l - hue(a.hex).l);
	const colors = rest.filter((c) => !neutral(c)).sort((a, b) => hue(a.hex).h - hue(b.hex).h || hue(b.hex).l - hue(a.hex).l);
	return [...own, ...neutrals, ...colors];
}

/** Smallest slice in a design circle, in percent, so thin parts (laces) stay visible. */
const MIN_SLICE = 2;

/** The design circle's slices: one per distinct color, in proportion to the zones' surface shares. */
export function designSegments(zones: DesignZones, shares: Record<string, number>): Array<{ hex: string; share: number }> {
	const byHex = new Map<string, number>();
	for (const zone of ZONE_ORDER) {
		const hex = zones[zone]?.toUpperCase();
		if (!hex) continue;
		byHex.set(hex, (byHex.get(hex) ?? 0) + Math.max(MIN_SLICE, shares[zone] ?? 0));
	}
	return [...byHex].map(([hex, share]) => ({ hex, share }));
}

/** "Upper Navy, Sole Gum": the circle's accessible name. */
export function describeDesign(zones: DesignZones): string {
	return ZONE_ORDER.filter((z) => zones[z])
		.map((z) => `${ZONE_LABELS[z]} ${paletteColor(zones[z])?.name ?? zones[z]}`)
		.join(', ');
}
