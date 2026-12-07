/**
 * /customize (plan 14): the "Your saved designs" section. Visitors get a sign-in card; members get
 * their 4 latest saved designs, read in the browser as the member (listDesigns filters on _owner),
 * each reopening on its product page (?code=…&from=customize).
 */
import { getMemberState, subscribeMember } from '../wix/members/member-store';
import { listDesigns, type SavedDesign } from '../data/designs';
import { describeDesign, designSegments } from '../data/palette';
import { swatchFill } from '../components/ui/swatch';
import { reportError } from './analytics';
import { imgSrc } from '../wix/media';

const LIMIT = 4;

function el<K extends keyof HTMLElementTagNameMap>(tag: K, className: string, text?: string): HTMLElementTagNameMap[K] {
	const node = document.createElement(tag);
	node.className = className;
	if (text) node.textContent = text;
	return node;
}

function card(d: SavedDesign): HTMLLIElement {
	const li = el('li', 'studio-design');
	const a = el('a', 'studio-design__link');
	a.href = `/products/${encodeURIComponent(d.productSlug)}?code=${encodeURIComponent(d.code)}&from=customize`;
	const media = el('span', 'studio-design__media tone-sand');
	if (d.imageUrl) {
		const img = el('img', 'studio-design__img');
		img.src = imgSrc(d.imageUrl, 400, 400);
		img.alt = '';
		img.width = 200;
		img.height = 200;
		media.append(img);
	}
	const circle = el('span', 'studio-design__circle swatch__dot swatch__dot--mix');
	circle.setAttribute('style', swatchFill(Object.values(d.zones)[0] ?? '', designSegments(d.zones, d.shares)));
	circle.setAttribute('role', 'img');
	circle.setAttribute('aria-label', `Custom design: ${describeDesign(d.zones)}`);
	media.append(circle);
	const body = el('span', 'studio-design__body');
	body.append(el('span', 'studio-design__name', d.productName || 'Custom design'), el('span', 'studio-design__code', d.code));
	a.append(media, body);
	li.append(a);
	return li;
}

export function initCustomizePage(root: HTMLElement) {
	const list = root.querySelector<HTMLUListElement>('[data-designs-list]')!;
	const showMember = (state: 'loading' | 'visitor' | 'member') =>
		root.querySelectorAll<HTMLElement>('[data-studio-state]').forEach((n) => (n.hidden = n.dataset.studioState !== state));
	const showDesigns = (state: 'loading' | 'empty' | 'error' | 'list') =>
		root.querySelectorAll<HTMLElement>('[data-designs-state]').forEach((n) => (n.hidden = n.dataset.designsState !== state));

	let loadedFor = '';
	const render = () => {
		const { loading, loggedIn, member } = getMemberState();
		if (loading) return showMember('loading');
		if (!loggedIn || !member) {
			loadedFor = '';
			return showMember('visitor');
		}
		showMember('member');
		if (loadedFor === member.id) return;
		const memberId = (loadedFor = member.id);
		showDesigns('loading');
		listDesigns({ memberId, limit: LIMIT }).then(
			(designs) => {
				if (loadedFor !== memberId) return;
				list.replaceChildren(...designs.map(card));
				showDesigns(designs.length ? 'list' : 'empty');
			},
			(e) => {
				if (loadedFor !== memberId) return;
				showDesigns('error');
				reportError(e, { area: 'designs' });
			},
		);
	};
	subscribeMember(render);
	// The store only notifies on changes: read the current state right away.
	render();
}
