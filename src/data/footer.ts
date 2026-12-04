/** The site footer's content, shared by every page that shows the footer. */
import type { FooterColumn, FooterSocial } from '../components/ui/SiteFooter.astro';

// Placeholders until Kix has social accounts: add an href to each to make it a real link.
const socialPlaceholders: FooterSocial[] = [{ brand: 'instagram' }, { brand: 'x' }, { brand: 'youtube' }, { brand: 'facebook' }];

const footerColumns: FooterColumn[] = [
	{
		title: 'Shop',
		links: [
			{ label: 'Men', href: '/category/men' },
			{ label: 'Women', href: '/category/women' },
			{ label: 'Kids', href: '/category/kids' },
			{ label: 'Customize', href: '/customize' },
			{ label: 'Sale', href: '/category/sale' },
		],
	},
	{
		title: 'Support',
		links: [
			{ label: 'Help Center', href: '/help' },
			{ label: 'Shipping', href: '/help/shipping' },
			{ label: 'Returns', href: '/help/returns' },
			{ label: 'Order Status', href: '/account/orders' },
			{ label: 'Size Guide', href: '/help/size-guide' },
		],
	},
	{
		title: 'Company',
		links: [
			{ label: 'About Kix', href: '/about' },
			{ label: 'Sustainability', href: '/sustainability' },
			{ label: 'Careers', href: '/careers' },
			{ label: 'Investors', href: '/investors' },
			{ label: 'News', href: '/news' },
		],
	},
];

export const footer = {
	columns: footerColumns,
	legal: '© 2026 Kix. All rights reserved.',
	newsletter: { title: 'Join Our Newsletter', text: 'Be the first to know about new releases.' },
	social: socialPlaceholders,
};
