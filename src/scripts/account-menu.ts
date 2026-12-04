/** Header account menu (plan 04): renders from the kit's member store; menu keyboard behaviour. */
import { getMemberState, logout, subscribeMember } from '../wix/members/member-store';
import { resetAnalytics, track } from './analytics';

export function fillAvatar(root: ParentNode, name: string, photoUrl: string) {
	const img = root.querySelector<HTMLImageElement>('[data-avatar-img]');
	const initial = root.querySelector<HTMLElement>('[data-avatar-initial]');
	if (img) {
		if (photoUrl) img.src = photoUrl;
		img.hidden = !photoUrl;
	}
	if (initial) {
		initial.textContent = (name.trim().charAt(0) || 'K').toUpperCase();
		initial.hidden = Boolean(photoUrl);
	}
}

export function initAccountMenu(root: HTMLElement) {
	const signIn = root.querySelector<HTMLAnchorElement>('[data-account-signin]')!;
	const trigger = root.querySelector<HTMLButtonElement>('[data-account-trigger]')!;
	const panel = root.querySelector<HTMLElement>('[data-account-panel]')!;
	const items = () => [...panel.querySelectorAll<HTMLElement>('[role="menuitem"]')];
	panel.id ||= `account-menu-${Math.random().toString(36).slice(2, 8)}`;
	trigger.setAttribute('aria-controls', panel.id);

	// Keep the visitor's way back: sign-in returns to the page they were on.
	const here = location.pathname + location.search;
	if (!['/sign-in', '/create-account', '/forgot-password'].includes(location.pathname)) {
		signIn.href = `/sign-in?returnTo=${encodeURIComponent(here)}`;
	}

	const open = (focusFirst = true) => {
		panel.hidden = false;
		trigger.setAttribute('aria-expanded', 'true');
		if (focusFirst) items()[0]?.focus();
	};
	const close = (returnFocus = false) => {
		panel.hidden = true;
		trigger.setAttribute('aria-expanded', 'false');
		if (returnFocus) trigger.focus();
	};

	trigger.addEventListener('click', () => (panel.hidden ? open() : close()));
	trigger.addEventListener('keydown', (e) => {
		if (e.key === 'ArrowDown') {
			e.preventDefault();
			open();
		}
	});
	panel.addEventListener('keydown', (e) => {
		const list = items();
		const i = list.indexOf(document.activeElement as HTMLElement);
		if (e.key === 'Escape') {
			e.preventDefault();
			close(true);
		} else if (e.key === 'ArrowDown') {
			e.preventDefault();
			list[(i + 1) % list.length]?.focus();
		} else if (e.key === 'ArrowUp') {
			e.preventDefault();
			list[(i - 1 + list.length) % list.length]?.focus();
		} else if (e.key === 'Tab') {
			close();
		}
	});
	document.addEventListener('click', (e) => {
		if (!panel.hidden && !root.contains(e.target as Node)) close();
	});
	panel.querySelector('[data-account-signout]')?.addEventListener('click', () => {
		close();
		track('signed_out', { from: 'menu' }, { beacon: true });
		resetAnalytics();
		void logout('/');
	});

	subscribeMember(() => {
		const { loading, loggedIn, member } = getMemberState();
		const isMember = !loading && loggedIn;
		signIn.hidden = isMember;
		trigger.hidden = !isMember;
		if (!isMember) return close();
		const name = member?.displayName || 'Member';
		fillAvatar(trigger, name, member?.photoUrl ?? '');
		const nameEl = panel.querySelector<HTMLElement>('[data-account-name]');
		const emailEl = panel.querySelector<HTMLElement>('[data-account-email]');
		if (nameEl) nameEl.textContent = name;
		if (emailEl) {
			emailEl.textContent = member?.loginEmail ?? '';
			emailEl.hidden = !member?.loginEmail;
		}
	});
}
