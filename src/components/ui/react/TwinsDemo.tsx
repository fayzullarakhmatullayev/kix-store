/**
 * Renders every React twin with live state, for /design-system only: proves the twins look
 * and behave like the Astro primitives (same classes from ../variants.ts).
 */
import { useState } from 'react';
import { Button } from './Button';
import { ColorSwatch, type SwatchOption } from './ColorSwatch';
import { IconButton } from './IconButton';
import { QuantityStepper } from './QuantityStepper';
import { SizeSelector } from './SizeSelector';
import { ThumbnailStrip, type ThumbnailItem } from './Thumbnail';

interface Props {
	swatches: SwatchOption[];
	sizes: string[];
	views: ThumbnailItem[];
}

export default function TwinsDemo({ swatches, sizes, views }: Props) {
	const [color, setColor] = useState(swatches[2]?.value ?? '');
	const [size, setSize] = useState<string | null>('8');
	const [qty, setQty] = useState(1);
	const [view, setView] = useState(views[0]?.value ?? '');
	const [saved, setSaved] = useState(false);

	return (
		<div className="ds-stack" data-twins>
			<Button icon="bag" chevron block>
				Add to Cart
			</Button>
			<div className="ds-icon-row">
				<IconButton icon="heart" label="Add to wishlist" pressed={saved} onClick={() => setSaved((s) => !s)} />
				<IconButton icon="share" label="Share" />
				<IconButton icon="bookmark" label="Save design" pressed={false} />
				<IconButton icon="bag" label="Add to cart" variant="solid" />
			</div>
			<ColorSwatch name="twin-color" options={swatches} value={color} onChange={setColor} />
			<SizeSelector name="twin-size" options={sizes.map((s) => ({ value: s }))} value={size} onChange={setSize} />
			<QuantityStepper value={qty} onChange={setQty} />
			<ThumbnailStrip name="twin-view" items={views} value={view} onChange={setView} />
			<p className="panel__subtitle" aria-live="polite">
				Selected: {swatches.find((s) => s.value === color)?.label} · size {size ?? 'none'} · qty {qty} · {view}
			</p>
		</div>
	);
}
