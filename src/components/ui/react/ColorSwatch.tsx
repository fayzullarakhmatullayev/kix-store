/** React twin of ColorSwatch.astro (controlled). */
import type React from 'react';
import { isLightHex, swatchFill, type SwatchSegment } from '../swatch';
import { cx, swatchClass } from '../variants';

export interface SwatchOption {
	value: string;
	label: string;
	hex: string;
	/** False when it can't be bought with the other picks: shown but not selectable. */
	available?: boolean;
	/** A custom design: the circle is split into these colors in proportion (`hex` is its fallback). */
	segments?: SwatchSegment[];
}

/** swatchFill returns one CSS declaration (shared with the Astro twin): turn it into a style object. */
function cssText(decl: string): React.CSSProperties {
	const [prop, ...value] = decl.split(':');
	return { [prop.trim().replace(/-([a-z])/g, (_, c: string) => c.toUpperCase())]: value.join(':').trim() } as React.CSSProperties;
}

export interface ColorSwatchProps {
	name: string;
	label?: string;
	options: SwatchOption[];
	value: string | null;
	onChange: (value: string) => void;
	className?: string;
}

export function ColorSwatch({ name, label = 'Color', options, value, onChange, className }: ColorSwatchProps) {
	return (
		<fieldset className={cx('swatches', className)}>
			<legend className="visually-hidden">{label}</legend>
			{options.map((o) => (
				<label key={o.value} className={cx(swatchClass, (!!o.segments?.length || isLightHex(o.hex)) && 'swatch--light')} title={o.label}>
					<input
						type="radio"
						name={name}
						value={o.value}
						checked={o.value === value}
						disabled={o.available === false}
						onChange={() => onChange(o.value)}
						className="visually-hidden"
					/>
					<span className={cx('swatch__dot', !!o.segments?.length && 'swatch__dot--mix')} style={cssText(swatchFill(o.hex, o.segments))} />
					<span className="visually-hidden">{o.label}</span>
				</label>
			))}
		</fieldset>
	);
}
