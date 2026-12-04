/** React twins of Thumbnail.astro and ThumbnailStrip.astro (controlled). */
import { cx, thumbClass, thumbStripClass } from '../variants';
import { Icon } from './Icon';

export interface ThumbnailItem {
	value: string;
	label: string;
	src?: string;
	is3d?: boolean;
	/** Shown but not selectable (the 3D view until it exists). */
	disabled?: boolean;
	/** Extra text for screen readers ("3D view coming soon"). */
	note?: string;
}

export interface ThumbnailProps {
	name: string;
	item: ThumbnailItem;
	checked: boolean;
	onSelect: (value: string) => void;
}

export function Thumbnail({ name, item, checked, onSelect }: ThumbnailProps) {
	return (
		<label className={thumbClass}>
			<input type="radio" name={name} value={item.value} checked={checked} disabled={item.disabled} onChange={() => onSelect(item.value)} className="visually-hidden" />
			<span className="thumb__media">
				{item.src ? (
					<img src={item.src} alt="" width={160} height={160} loading="lazy" decoding="async" className="thumb__img" />
				) : (
					<span className="thumb__placeholder" data-placeholder="product-view">
						<Icon name="image-off" />
					</span>
				)}
				{item.is3d && <Icon name="rotate-3d" size="sm" className="thumb__3d" />}
			</span>
			<span className="thumb__label">{item.label}</span>
			{item.note && <span className="visually-hidden">{item.note}</span>}
		</label>
	);
}

export interface ThumbnailStripProps {
	name: string;
	label?: string;
	items: ThumbnailItem[];
	value: string;
	onChange: (value: string) => void;
	className?: string;
}

export function ThumbnailStrip({ name, label = 'Product views', items, value, onChange, className }: ThumbnailStripProps) {
	return (
		<fieldset className={cx(thumbStripClass, className)}>
			<legend className="visually-hidden">{label}</legend>
			{items.map((item) => (
				<Thumbnail key={item.value} name={name} item={item} checked={item.value === value} onSelect={onChange} />
			))}
		</fieldset>
	);
}
