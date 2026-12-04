/** React twin of SwatchFilter.astro (controlled multi-select). */
import { isLightHex } from '../swatch';
import { cx, swatchClass } from '../variants';
import type { SwatchOption } from './ColorSwatch';

export interface SwatchFilterProps {
	name: string;
	label?: string;
	options: SwatchOption[];
	value: string[];
	onToggle: (value: string) => void;
	className?: string;
}

export function SwatchFilter({ name, label = 'Color', options, value, onToggle, className }: SwatchFilterProps) {
	return (
		<fieldset className={cx('swatches', 'swatches--filter', className)}>
			<legend className="visually-hidden">{label}</legend>
			{options.map((o) => (
				<label key={o.value} className={cx(swatchClass, isLightHex(o.hex) && 'swatch--light')} title={o.label}>
					<input type="checkbox" name={name} value={o.value} checked={value.includes(o.value)} onChange={() => onToggle(o.value)} className="visually-hidden" />
					<span className="swatch__dot" style={{ backgroundColor: o.hex }} />
					<span className="visually-hidden">{o.label}</span>
				</label>
			))}
		</fieldset>
	);
}
