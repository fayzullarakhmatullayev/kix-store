/** React twin of Alert.astro. */
import type { ReactNode } from 'react';
import { cx } from '../variants';
import { Icon } from './Icon';

export function Alert({ variant = 'error', children, className }: { variant?: 'error' | 'info'; children: ReactNode; className?: string }) {
	return (
		<div className={cx('alert', `alert--${variant}`, className)} role="alert">
			<Icon name="alert" size="sm" className="alert__icon" />
			<p className="alert__text">{children}</p>
		</div>
	);
}
