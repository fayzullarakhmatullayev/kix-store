/** React twin of SectionHeader.astro. */
import { cx } from '../variants';

export function SectionHeader({ title, action, level = 'h2', id, className }: { title: string; action?: { label: string; href: string }; level?: 'h2' | 'h3'; id?: string; className?: string }) {
	const Heading = level;
	return (
		<div className={cx('section-header', className)}>
			<Heading id={id} className={cx('section-header__title', level === 'h3' && 'section-header__title--sm')}>
				{title}
			</Heading>
			{action && (
				<a href={action.href} className="section-header__action">
					{action.label}
					<span className="visually-hidden"> {title}</span>
				</a>
			)}
		</div>
	);
}
