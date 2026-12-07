/**
 * The customizer panel (plan 12): pick a part, then a palette color for it. Composed only of
 * design-system primitives (SizeSelector chips for parts, ColorSwatch for the palette, Button).
 * Stateless: ProductDetailView owns the design and saving.
 */
import { useEffect, useRef, useState } from 'react';
import { ZONE_LABELS, ZONE_ORDER, paletteColor, type DesignZones, type PaletteColor } from '../../data/palette';
import { Button } from '../ui/react/Button';
import { ColorSwatch } from '../ui/react/ColorSwatch';
import { SizeSelector } from '../ui/react/SizeSelector';
import { buttonClass, cx } from '../ui/variants';

export type SaveState = 'signed-out' | 'idle' | 'saving' | 'saved' | 'exists' | 'error' | 'unknown';

export interface DesignPanelProps {
	productName: string;
	/** The zones this shoe's model has. */
	zones: string[];
	design: DesignZones;
	palette: PaletteColor[];
	/** The colorway the design started from ("Cloud White"). */
	baseName: string;
	onPick: (zone: string, hex: string) => void;
	onReset: () => void;
	onDone: () => void;
	save: { state: SaveState; onSave: () => void; signInHref: string };
}

const SAVE_NOTE: Partial<Record<SaveState, { tone?: 'done' | 'error'; text: string }>> = {
	saved: { tone: 'done', text: 'Saved to your account.' },
	exists: { text: 'Already saved to your account.' },
	error: { tone: 'error', text: 'We couldn’t save this design. Try again.' },
};

export default function DesignPanel({ productName, zones, design, palette, baseName, onPick, onReset, onDone, save }: DesignPanelProps) {
	const parts = ZONE_ORDER.filter((z) => zones.includes(z));
	const [part, setPart] = useState<string>(parts[0] ?? '');
	const ref = useRef<HTMLElement>(null);
	useEffect(() => ref.current?.focus(), []);
	const current = paletteColor(design[part] ?? '');
	const note = SAVE_NOTE[save.state];

	return (
		<section ref={ref} className="design-panel pdp-design" aria-label={`Customize ${productName}`} tabIndex={-1}>
			<SizeSelector
				name="design-part"
				label="Part"
				options={parts.map((z) => ({ value: z, label: ZONE_LABELS[z] }))}
				value={part}
				onChange={setPart}
				className="design-panel__parts"
			/>
			<p className="pdp-label design-panel__current">
				{ZONE_LABELS[part]}: <span className="pdp-label__value">{current?.name ?? 'Choose a color'}</span>
			</p>
			<ColorSwatch
				name="design-color"
				label={`${ZONE_LABELS[part]} color`}
				options={palette.map((c) => ({ value: c.hex, label: c.name, hex: c.hex }))}
				value={current?.hex ?? null}
				onChange={(hex) => onPick(part, hex)}
				className="design-panel__palette"
			/>
			<div className="design-panel__actions">
				{save.state === 'signed-out' ? (
					<a className={buttonClass({ variant: 'secondary' })} href={save.signInHref}>
						<span className="btn__label">Sign in to save</span>
					</a>
				) : (
					<Button variant="secondary" icon="bookmark" disabled={save.state === 'saving' || save.state === 'unknown'} onClick={save.onSave}>
						{save.state === 'saving' ? 'Saving…' : 'Save design'}
					</Button>
				)}
				<Button variant="primary" onClick={onDone}>
					Done
				</Button>
				<button type="button" className="text-link text-link--small design-panel__reset" onClick={onReset}>
					Reset to {baseName}
				</button>
			</div>
			<p className={cx('pdp-status', note?.tone === 'done' && 'pdp-status--done', note?.tone === 'error' && 'pdp-status--error')} aria-live="polite">
				{note?.text}
				{save.state === 'saved' && (
					<>
						{' '}
						<a className="text-link text-link--small" href="/account#saved-designs">
							View saved designs
						</a>
					</>
				)}
			</p>
		</section>
	);
}
