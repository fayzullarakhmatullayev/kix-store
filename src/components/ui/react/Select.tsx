/** React twin of Select.astro (controlled). */
import { useId } from 'react';
import { cx, fieldClass } from '../variants';
import { Icon } from './Icon';

export interface SelectProps {
	label: string;
	options: Array<{ value: string; label: string; disabled?: boolean }>;
	value: string;
	onChange: (value: string) => void;
	className?: string;
}

export function Select({ label, options, value, onChange, className }: SelectProps) {
	const id = useId();
	return (
		<div className={cx(fieldClass, 'field--select', className)}>
			<label htmlFor={id} className="visually-hidden">
				{label}
			</label>
			<select id={id} className="field__input field__select" value={value} onChange={(e) => onChange(e.target.value)}>
				{options.map((o) => (
					<option key={o.value} value={o.value} disabled={o.disabled}>
						{o.label}
					</option>
				))}
			</select>
			<Icon name="chevron-down" className="field__chevron" />
		</div>
	);
}
