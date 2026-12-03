/** React twin of ColorSwatch.astro (controlled). */
import { isLightHex } from '../swatch';
import { cx, swatchClass } from '../variants';

export interface SwatchOption {
	value: string;
	label: string;
	hex: string;
}

export interface ColorSwatchProps {
	name: string;
	label?: string;
	options: SwatchOption[];
	value: string;
	onChange: (value: string) => void;
	className?: string;
}

export function ColorSwatch({ name, label = 'Color', options, value, onChange, className }: ColorSwatchProps) {
	return (
		<fieldset className={cx('swatches', className)}>
			<legend className="visually-hidden">{label}</legend>
			{options.map((o) => (
				<label key={o.value} className={cx(swatchClass, isLightHex(o.hex) && 'swatch--light')} title={o.label}>
					<input
						type="radio"
						name={name}
						value={o.value}
						checked={o.value === value}
						onChange={() => onChange(o.value)}
						className="visually-hidden"
					/>
					<span className="swatch__dot" style={{ backgroundColor: o.hex }} />
					<span className="visually-hidden">{o.label}</span>
				</label>
			))}
		</fieldset>
	);
}
