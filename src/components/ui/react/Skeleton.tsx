/** React twin of Skeleton.astro: loading placeholder bars, the last one shorter. */
import { cx } from '../variants';

export function Skeleton({ lines = 3, label = 'Loading', className }: { lines?: number; label?: string; className?: string }) {
	return (
		<div className={cx('skeleton', className)} role="status" aria-label={label}>
			{Array.from({ length: lines }, (_, i) => (
				<span key={i} className={cx('skeleton__line', i === lines - 1 && 'skeleton__line--short')} />
			))}
		</div>
	);
}
