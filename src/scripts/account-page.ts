/**
 * /account (plan 04): renders the kit's member store into four states, saves the name a new member
 * typed at sign up (sessionStorage, once), and lets the member edit their name and sign out.
 * Names are saved through /api/account/name (elevated, caller-checked server endpoint).
 */
import { getMemberState, logout, refreshMember, subscribeMember } from '../wix/members/member-store';
import { PENDING_NAME_KEY, hideAlert, setLoading, showAlert, wireValidation } from './auth-form';
import { fillAvatar } from './account-menu';
import { reportError, resetAnalytics, track } from './analytics';
import { badgeClass, buttonClass } from '../components/ui/variants';
import { swatchFill } from '../components/ui/swatch';
import { deleteDesign, listDesigns, type SavedDesign } from '../data/designs';
import { describeDesign, designSegments } from '../data/palette';
import { imgSrc } from '../wix/media';
import { listMyOrders, type Order } from '../data/orders';

type State = 'loading' | 'visitor' | 'member' | 'noprofile';

async function saveName(firstName: string, lastName: string): Promise<{ ok: boolean; error?: string }> {
	const res = await fetch('/api/account/name', {
		method: 'POST',
		headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
		body: JSON.stringify({ firstName, lastName }),
		credentials: 'same-origin',
	});
	const body = (await res.json().catch(() => ({}))) as { error?: string };
	return res.ok ? { ok: true } : { ok: false, error: body.error ?? 'We couldn’t save your name right now. Try again.' };
}

function formatSince(iso: string): string {
	if (!iso) return '';
	const d = new Date(`${iso}T00:00:00`);
	return Number.isNaN(d.getTime()) ? '' : `Member since ${d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}`;
}

/** Saved designs (plan 12): the member's own designs, newest first, with Open and an inline-confirmed Delete. */
function savedDesigns(card: HTMLElement) {
	const list = card.querySelector<HTMLUListElement>('[data-designs-list]')!;
	const show = (state: 'loading' | 'empty' | 'error' | 'list') =>
		card.querySelectorAll<HTMLElement>('[data-designs-state]').forEach((el) => (el.hidden = el.dataset.designsState !== state));
	const el = <K extends keyof HTMLElementTagNameMap>(tag: K, className: string, text?: string) => {
		const node = document.createElement(tag);
		node.className = className;
		if (text) node.textContent = text;
		return node;
	};
	const button = (variant: 'primary' | 'secondary', label: string, tag: 'a' | 'button' = 'button') => {
		const b = el(tag, buttonClass({ variant, size: 'sm' }));
		if (b instanceof HTMLButtonElement) b.type = 'button';
		b.append(el('span', 'btn__label', label));
		return b;
	};
	const textButton = (label: string) => {
		const b = el('button', 'text-link text-link--small', label);
		b.type = 'button';
		return b;
	};

	const item = (d: SavedDesign) => {
		const li = el('li', 'saved-design');
		// The colorway it started from; a plain tile when there's no photo.
		const img = d.imageUrl ? el('img', 'saved-design__image') : el('span', 'saved-design__image');
		if (img instanceof HTMLImageElement) {
			img.alt = '';
			img.width = 64;
			img.height = 64;
			img.src = imgSrc(d.imageUrl, 128, 128);
		}
		const circle = el('span', 'saved-design__circle swatch__dot swatch__dot--mix');
		circle.setAttribute('style', swatchFill(Object.values(d.zones)[0] ?? '', designSegments(d.zones, d.shares)));
		circle.setAttribute('role', 'img');
		circle.setAttribute('aria-label', describeDesign(d.zones));
		const text = el('div', 'saved-design__text');
		const date = d.createdAt ? new Date(d.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '';
		text.append(el('p', 'saved-design__name', d.productName || 'Custom design'), el('p', 'saved-design__meta', [date && `Saved ${date}`, d.code].filter(Boolean).join(' · ')));
		const actions = el('div', 'saved-design__actions');
		li.append(img, circle, text, actions);

		const idle = () => {
			const open = button('secondary', 'Open', 'a') as HTMLAnchorElement;
			open.href = `/products/${encodeURIComponent(d.productSlug)}?code=${encodeURIComponent(d.code)}&from=account`;
			open.setAttribute('aria-label', `Open ${d.productName} design ${d.code}`);
			const del = textButton('Delete');
			del.setAttribute('aria-label', `Delete ${d.productName} design ${d.code}`);
			del.addEventListener('click', confirm);
			actions.replaceChildren(open, del);
		};
		const confirm = () => {
			const ask = el('span', 'saved-design__ask', 'Delete this design?');
			const yes = button('primary', 'Delete');
			const no = textButton('Cancel');
			no.addEventListener('click', () => {
				idle();
				actions.querySelector<HTMLElement>('button')?.focus();
			});
			yes.addEventListener('click', async () => {
				setLoading(yes, true);
				try {
					await deleteDesign(d.id);
					li.remove();
					if (!list.children.length) show('empty');
				} catch (e) {
					setLoading(yes, false);
					ask.textContent = 'We couldn’t delete it. Try again?';
					reportError(e, { area: 'designs' });
				}
			});
			actions.replaceChildren(ask, yes, no);
			no.focus();
		};
		idle();
		return li;
	};

	let loadedFor = '';
	return (memberId: string) => {
		if (loadedFor === memberId) return;
		loadedFor = memberId;
		show('loading');
		listDesigns({ memberId }).then(
			(designs) => {
				if (loadedFor !== memberId) return;
				list.replaceChildren(...designs.map(item));
				show(designs.length ? 'list' : 'empty');
			},
			(e) => {
				if (loadedFor !== memberId) return;
				show('error');
				reportError(e, { area: 'designs' });
			},
		);
	};
}

/** The Orders card (plan 13): newest first, each expanding to its lines. */
function pastOrders(card: HTMLElement) {
	const list = card.querySelector<HTMLUListElement>('[data-orders-list]')!;
	const show = (state: 'loading' | 'empty' | 'error' | 'list') =>
		card.querySelectorAll<HTMLElement>('[data-orders-state]').forEach((el) => (el.hidden = el.dataset.ordersState !== state));
	const el = <K extends keyof HTMLElementTagNameMap>(tag: K, className: string, text?: string) => {
		const node = document.createElement(tag);
		node.className = className;
		if (text) node.textContent = text;
		return node;
	};
	const date = (iso: string) => (iso ? new Date(iso).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) : '');

	const item = (o: Order) => {
		const li = el('li', 'order-row');
		const details = el('details', 'order-row__details');
		const summary = el('summary', 'order-row__summary');
		const head = el('span', 'order-row__head');
		head.append(el('span', 'order-row__number', `Order #${o.number}`), el('span', 'order-row__meta', `${date(o.createdAt)} · ${o.itemCount} ${o.itemCount === 1 ? 'item' : 'items'}`));
		summary.append(head, el('span', badgeClass(o.paymentStatus === 'PAID' ? 'success' : 'neutral'), o.paymentLabel), el('span', 'order-row__total', o.total));
		const lines = el('ul', 'order-row__lines');
		for (const l of o.lines) {
			const line = el('li', 'order-row__line');
			const body = el('span', 'order-row__line-body');
			body.append(el('span', 'order-row__line-name', l.name));
			for (const d of l.descriptionLines) body.append(el('span', 'order-row__line-meta', d));
			line.append(body, el('span', 'order-row__line-price', `${l.quantity} × ${l.price}`));
			lines.append(line);
		}
		details.append(summary, lines);
		li.append(details);
		return li;
	};

	let loadedFor = '';
	return (memberId: string) => {
		if (loadedFor === memberId) return;
		loadedFor = memberId;
		show('loading');
		listMyOrders().then(
			(orders) => {
				if (loadedFor !== memberId) return;
				list.replaceChildren(...orders.map(item));
				show(orders.length ? 'list' : 'empty');
			},
			(e) => {
				if (loadedFor !== memberId) return;
				show('error');
				reportError(e, { area: 'orders' });
			},
		);
	};
}

export function initAccountPage(root: HTMLElement) {
	const designsCard = root.querySelector<HTMLElement>('[data-saved-designs]');
	const loadDesigns = designsCard ? savedDesigns(designsCard) : null;
	const ordersCard = root.querySelector<HTMLElement>('[data-orders]');
	const loadOrders = ordersCard ? pastOrders(ordersCard) : null;
	const show = (state: State) =>
		root.querySelectorAll<HTMLElement>('[data-account-state]').forEach((el) => (el.hidden = el.dataset.accountState !== state));
	const form = root.querySelector<HTMLFormElement>('form[data-name-form]')!;
	const save = form.querySelector<HTMLButtonElement>('button[type="submit"]');
	const validate = wireValidation(form);
	const first = form.querySelector<HTMLInputElement>('#ac-first-name')!;
	const last = form.querySelector<HTMLInputElement>('#ac-last-name')!;
	let filledFor = '';
	let pendingTried = false;

	const savePendingName = async () => {
		pendingTried = true;
		let pending: { firstName?: string; lastName?: string } | null = null;
		try {
			pending = JSON.parse(sessionStorage.getItem(PENDING_NAME_KEY) ?? 'null');
		} catch {
			pending = null;
		}
		if (!pending?.firstName || !pending?.lastName) return;
		const result = await saveName(pending.firstName, pending.lastName);
		sessionStorage.removeItem(PENDING_NAME_KEY);
		if (result.ok) {
			showAlert(form, 'info', 'Welcome to Kix. We saved your name.');
			await refreshMember();
		} else {
			showAlert(form, 'error', result.error ?? 'We couldn’t save your name.');
		}
	};

	const render = () => {
		const { loading, loggedIn, member } = getMemberState();
		if (loading) return show('loading');
		if (!loggedIn) return show('visitor');
		if (!member) return show('noprofile');
		show('member');
		loadOrders?.(member.id);
		loadDesigns?.(member.id);
		const name = member.displayName || 'Member';
		fillAvatar(root.querySelector('[data-account-state="member"]')!, name, member.photoUrl);
		root.querySelector<HTMLElement>('[data-member-name]')!.textContent = name;
		root.querySelector<HTMLElement>('[data-member-email]')!.textContent = member.loginEmail;
		root.querySelector<HTMLElement>('[data-member-since]')!.textContent = formatSince(member.memberSince);
		// Fill the name fields once per member (don't overwrite what they're typing).
		if (filledFor !== member.id) {
			filledFor = member.id;
			first.value = member.firstName;
			last.value = member.lastName;
		}
		if (!pendingTried) void savePendingName();
	};
	subscribeMember(render);
	// The store only notifies on changes: a script that subscribes after the header loaded the member reads it here.
	render();

	form.addEventListener('submit', async (e) => {
		e.preventDefault();
		hideAlert(form);
		if (!validate()) return;
		setLoading(save, true);
		try {
			const result = await saveName(first.value.trim(), last.value.trim());
			if (result.ok) {
				showAlert(form, 'info', 'Saved.');
				filledFor = '';
				await refreshMember();
			} else showAlert(form, 'error', result.error ?? 'We couldn’t save your name.');
		} catch {
			showAlert(form, 'error', 'We couldn’t reach Kix right now. Check your connection and try again.');
		} finally {
			setLoading(save, false);
		}
	});

	root.querySelectorAll<HTMLButtonElement>('[data-signout]').forEach((b) =>
		b.addEventListener('click', () => {
			setLoading(b, true);
			track('signed_out', { from: 'account' }, { beacon: true });
			resetAnalytics();
			void logout('/');
		}),
	);
}
