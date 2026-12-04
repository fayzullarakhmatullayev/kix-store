/** React twin of DetailTable.astro. */
import { cx } from '../variants';

export function DetailTable({ rows, label, className }: { rows: Array<{ label: string; value: string }>; label?: string; className?: string }) {
	return (
		<dl className={cx('detail-table', className)} aria-label={label}>
			{rows.map((r) => (
				<div key={r.label} className="detail-table__row">
					<dt className="detail-table__label">{r.label}</dt>
					<dd className="detail-table__value">{r.value}</dd>
				</div>
			))}
		</dl>
	);
}
