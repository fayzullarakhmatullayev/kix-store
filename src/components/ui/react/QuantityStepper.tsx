/** React twin of QuantityStepper.astro (controlled). Typed values commit on blur. */
import { useEffect, useState } from 'react';
import { cx, stepperClass } from '../variants';
import { Icon } from './Icon';

export interface QuantityStepperProps {
	value: number;
	onChange: (value: number) => void;
	min?: number;
	max?: number;
	name?: string;
	label?: string;
	className?: string;
}

export function QuantityStepper({ value, onChange, min = 1, max = 99, name = 'quantity', label = 'Quantity', className }: QuantityStepperProps) {
	const [draft, setDraft] = useState(String(value));
	useEffect(() => setDraft(String(value)), [value]);

	const commit = (n: number) => {
		const v = Math.min(max, Math.max(min, Number.isFinite(n) ? Math.round(n) : min));
		setDraft(String(v));
		if (v !== value) onChange(v);
	};

	return (
		<div className={cx(stepperClass, className)} role="group" aria-label={label}>
			<button type="button" className="stepper__btn" aria-label="Decrease quantity" disabled={value <= min} onClick={() => commit(value - 1)}>
				<Icon name="minus" />
			</button>
			<input
				className="stepper__value"
				type="number"
				inputMode="numeric"
				name={name}
				value={draft}
				min={min}
				max={max}
				aria-label={label}
				onChange={(e) => setDraft(e.target.value)}
				onBlur={() => commit(Number(draft))}
			/>
			<button type="button" className="stepper__btn" aria-label="Increase quantity" disabled={value >= max} onClick={() => commit(value + 1)}>
				<Icon name="plus" />
			</button>
		</div>
	);
}
