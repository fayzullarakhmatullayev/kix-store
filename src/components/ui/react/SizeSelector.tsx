/** React twin of SizeSelector.astro (controlled). */
import { cx, sizeOptionClass, sizeGridClass } from '../variants';

export interface SizeOption {
	value: string;
	label?: string;
	available?: boolean;
}

export interface SizeSelectorProps {
	name: string;
	label?: string;
	options: SizeOption[];
	value: string | null;
	onChange: (value: string) => void;
	showLabel?: boolean;
	className?: string;
}

export function SizeSelector({ name, label = 'Size', options, value, onChange, showLabel = true, className }: SizeSelectorProps) {
	return (
		<fieldset className={cx('size-selector', className)}>
			<legend className={cx('size-selector__label', !showLabel && 'visually-hidden')}>{label}</legend>
			<div className={sizeGridClass}>
				{options.map((o) => (
					<label key={o.value} className={sizeOptionClass}>
						<input
							type="radio"
							name={name}
							value={o.value}
							checked={o.value === value}
							disabled={o.available === false}
							onChange={() => onChange(o.value)}
							className="visually-hidden"
						/>
						<span>{o.label ?? o.value}</span>
					</label>
				))}
			</div>
		</fieldset>
	);
}
