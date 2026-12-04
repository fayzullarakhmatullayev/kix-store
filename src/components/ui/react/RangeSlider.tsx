/**
 * React twin of RangeSlider.astro. The handles move freely; `onCommit` runs on the inputs'
 * native `change` event (release, or a key press), never per step (AGENTS.md: React's onChange
 * fires on every step and would query Wix for each one).
 */
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { formatPrice } from '../../../data/store';
import { cx } from '../variants';

export interface RangeSliderProps {
	label: string;
	min: number;
	max: number;
	step?: number;
	value: [number, number];
	onCommit: (value: [number, number]) => void;
	className?: string;
}

export function RangeSlider({ label, min, max, step = 1, value, onCommit, className }: RangeSliderProps) {
	const [live, setLive] = useState<[number, number]>(value);
	const liveRef = useRef(live);
	liveRef.current = live;
	const commitRef = useRef(onCommit);
	commitRef.current = onCommit;
	const lowRef = useRef<HTMLInputElement>(null);
	const highRef = useRef<HTMLInputElement>(null);

	// Follow the applied value when it changes from outside (Clear filters, a new scope).
	const [v0, v1] = value;
	useEffect(() => setLive([v0, v1]), [v0, v1]);

	useEffect(() => {
		const commit = () => commitRef.current(liveRef.current);
		const inputs = [lowRef.current, highRef.current];
		for (const input of inputs) input?.addEventListener('change', commit);
		return () => {
			for (const input of inputs) input?.removeEventListener('change', commit);
		};
	}, []);

	const span = max - min || 1;
	const [lo, hi] = live;
	const style = { '--from': (lo - min) / span, '--to': (hi - min) / span } as CSSProperties;
	const name = label.toLowerCase();

	return (
		<div className={cx('range', className)} role="group" aria-label={label} style={style}>
			<div className="range__values" aria-hidden="true">
				<span>{formatPrice(lo)}</span>
				<span>{formatPrice(hi)}</span>
			</div>
			<div className="range__track">
				<span className="range__fill" />
				<input
					ref={lowRef}
					type="range"
					className="range__input"
					min={min}
					max={max}
					step={step}
					value={lo}
					aria-label={`Minimum ${name}`}
					aria-valuetext={formatPrice(lo)}
					onChange={(e) => setLive(([, h]) => [Math.min(Number(e.target.value), h), h])}
				/>
				<input
					ref={highRef}
					type="range"
					className="range__input"
					min={min}
					max={max}
					step={step}
					value={hi}
					aria-label={`Maximum ${name}`}
					aria-valuetext={formatPrice(hi)}
					onChange={(e) => setLive(([l]) => [l, Math.max(Number(e.target.value), l)])}
				/>
			</div>
		</div>
	);
}
