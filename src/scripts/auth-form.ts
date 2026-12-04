/**
 * Sign in / create account form controller (plans 03–04).
 *
 * Validation (plan 03), unchanged:
 * - Rules come from `data-rule` on each control (space-separated):
 *   required · email · password-strength · match:<input id> · checked · max:<n>
 *   Messages can be overridden with `data-msg-<rule>`; `data-label` names the field in messages.
 * - Errors show on blur once a field is touched, and for every field on submit (focus moves to
 *   the first invalid one). Fixing a field clears its error as the shopper types.
 *
 * Wix Members (plan 04): a valid submit goes through the wix-headless-kit member store
 * (src/wix/members/member-store.ts → @wix/astro's /api/auth/* routes). Never call the auth
 * routes or the SDK directly from here.
 * - SUCCESS: the store navigates through Wix and /api/auth/callback back to `returnTo`; keep loading.
 * - EMAIL_VERIFICATION_REQUIRED: swap to the code step (form[data-verify-form]); verifyEmail(code).
 * - OWNER_APPROVAL_REQUIRED: an info alert.
 * - FAILURE: Wix's message in the error alert (with a way forward for known codes).
 * Sign up stores first/last name in sessionStorage; /account saves them after the first sign-in
 * (Wix's signup takes credentials only).
 */
import { getMemberState, login, register, subscribeMember, verifyEmail } from '../wix/members/member-store';
import { clearPendingAuth, reportError, trackAfterAuth } from './analytics';
import type { LoginResult } from '../wix/members/auth';

type Control = HTMLInputElement;

export const PENDING_NAME_KEY = 'kix.pendingName';
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function messageFor(control: Control, rule: string, arg?: string): string {
	const custom = control.dataset[`msg${rule.replace(/(^|-)(\w)/g, (_, __, c: string) => c.toUpperCase())}`];
	if (custom) return custom;
	const label = (control.dataset.label ?? 'this field').toLowerCase();
	switch (rule) {
		case 'required':
			return `Enter your ${label}.`;
		case 'email':
			return 'Enter a valid email address, like name@example.com.';
		case 'password-strength':
			return 'Use at least 8 characters, with a letter and a number.';
		case 'match':
			return "Passwords don't match.";
		case 'checked':
			return 'Agree to continue.';
		case 'max':
			return `Use ${arg} characters or fewer.`;
		default:
			return 'Check this field.';
	}
}

function validate(control: Control, form: HTMLFormElement): string {
	const rules = (control.dataset.rule ?? '').split(/\s+/).filter(Boolean);
	const value = control.type === 'checkbox' ? '' : control.value.trim();
	for (const entry of rules) {
		const [rule, arg] = entry.split(':');
		if (rule === 'required' && !value) return messageFor(control, rule);
		if (rule === 'checked' && !control.checked) return messageFor(control, rule);
		if (!value) continue; // format rules only apply once there's a value
		if (rule === 'email' && !EMAIL_RE.test(value)) return messageFor(control, rule);
		if (rule === 'password-strength' && !(value.length >= 8 && /[A-Za-z]/.test(value) && /\d/.test(value))) return messageFor(control, rule);
		if (rule === 'max' && value.length > Number(arg)) return messageFor(control, rule, arg);
		if (rule === 'match') {
			const other = form.querySelector<Control>(`#${CSS.escape(arg ?? '')}`);
			if (other && other.value !== control.value) return messageFor(control, rule);
		}
	}
	return '';
}

function showError(control: Control, message: string) {
	const error = document.getElementById(`${control.id}-error`);
	const text = error?.querySelector<HTMLElement>('[data-field-error-text]');
	if (text) text.textContent = message;
	if (error) error.hidden = !message;
	if (message) control.setAttribute('aria-invalid', 'true');
	else control.removeAttribute('aria-invalid');
	// A hint repeats the rule: show it only while the field is neither valid nor in error.
	const hint = document.getElementById(`${control.id}-hint`);
	if (hint) hint.hidden = Boolean(message) || (control.value !== '' && !message);
}

export function setLoading(el: HTMLElement | null, loading: boolean) {
	if (!el) return;
	el.classList.toggle('is-loading', loading);
	if (el instanceof HTMLButtonElement) el.disabled = loading;
	if (loading) el.setAttribute('aria-busy', 'true');
	else el.removeAttribute('aria-busy');
}

/** Show the form's alert. `html` only ever comes from this file's own constants, never from Wix or the user. */
export function showAlert(form: HTMLFormElement, variant: 'error' | 'info', text: string, html?: string) {
	const alert = form.querySelector<HTMLElement>('[data-alert]');
	const body = alert?.querySelector<HTMLElement>('[data-alert-text]');
	if (!alert || !body) return;
	alert.classList.toggle('alert--error', variant === 'error');
	alert.classList.toggle('alert--info', variant === 'info');
	body.textContent = text;
	if (html) body.insertAdjacentHTML('beforeend', ` ${html}`);
	alert.hidden = false;
}

export function hideAlert(form: HTMLFormElement) {
	const alert = form.querySelector<HTMLElement>('[data-alert]');
	if (alert) alert.hidden = true;
}

/** Validation wiring shared by the credentials form and the code form. Returns a submit-time validator. */
export function wireValidation(form: HTMLFormElement): () => boolean {
	const controls = [...form.querySelectorAll<Control>('[data-rule]')];
	const touched = new Set<Control>();
	const check = (c: Control) => {
		const message = validate(c, form);
		showError(c, message);
		return message === '';
	};
	const dependents = (c: Control) => controls.filter((d) => (d.dataset.rule ?? '').includes(`match:${c.id}`));

	for (const c of controls) {
		c.addEventListener('blur', () => {
			if (c.type === 'checkbox') return;
			if (c.value !== '') touched.add(c);
			if (touched.has(c)) check(c);
		});
		c.addEventListener(c.type === 'checkbox' ? 'change' : 'input', () => {
			if (c.type === 'checkbox') touched.add(c);
			if (touched.has(c) || c.getAttribute('aria-invalid') === 'true') check(c);
			for (const d of dependents(c)) if (touched.has(d)) check(d);
		});
		const hint = document.getElementById(`${c.id}-hint`);
		if (hint) hint.hidden = c.value !== '';
	}

	return () => {
		controls.forEach((c) => touched.add(c));
		const invalid = controls.filter((c) => !check(c));
		if (invalid.length) invalid[0].focus();
		return invalid.length === 0;
	};
}

const value = (form: HTMLFormElement, name: string) => (form.elements.namedItem(name) as HTMLInputElement | null)?.value.trim() ?? '';

export function initAuthForm(form: HTMLFormElement) {
	const mode = form.dataset.authMode === 'sign-up' ? 'sign-up' : 'sign-in';
	const returnTo = form.dataset.returnTo || '/account';
	const card = form.closest<HTMLElement>('[data-auth-card]') ?? form.parentElement!;
	const verifyForm = card.querySelector<HTMLFormElement>('form[data-verify-form]');
	const submit = form.querySelector<HTMLButtonElement>('button[type="submit"]');
	const google = form.querySelector<HTMLElement>('[data-google]');
	const validateForm = wireValidation(form);
	let busy = false;

	/** One place that turns a Wix result into UI. `target` is the form the result belongs to. */
	const handle = (result: LoginResult, target: HTMLFormElement, button: HTMLElement | null) => {
		if (result.state === 'SUCCESS') return; // navigating through Wix; keep the spinner
		busy = false;
		setLoading(button, false);
		if (result.state === 'EMAIL_VERIFICATION_REQUIRED') return showVerify();
		clearPendingAuth();
		if (result.state === 'OWNER_APPROVAL_REQUIRED') {
			return showAlert(target, 'info', 'Your account is waiting for approval. You can sign in once it’s approved.');
		}
		const code = result.errorCode;
		if (code === 'resetPassword') {
			return showAlert(target, 'error', result.error ?? 'You need to reset your password before signing in.', '<a class="text-link text-link--body" href="/forgot-password">Reset password</a>');
		}
		if (code === 'emailAlreadyExists') {
			return showAlert(target, 'error', result.error ?? 'An account with this email already exists.', '<a class="text-link text-link--body" href="/sign-in">Sign in instead</a>');
		}
		showAlert(target, 'error', result.error ?? 'Something went wrong. Try again.');
	};

	const fail = (target: HTMLFormElement, button: HTMLElement | null) => {
		busy = false;
		setLoading(button, false);
		showAlert(target, 'error', 'We couldn’t reach Kix right now. Check your connection and try again.');
	};

	function showVerify() {
		if (!verifyForm) return showAlert(form, 'info', 'Check your email for a verification code.');
		const email = value(form, 'email');
		const slot = verifyForm.querySelector<HTMLElement>('[data-verify-email]');
		if (slot) slot.textContent = email;
		hideAlert(verifyForm);
		form.hidden = true;
		verifyForm.hidden = false;
		verifyForm.querySelector<HTMLInputElement>('input')?.focus();
	}

	form.addEventListener('submit', async (e) => {
		e.preventDefault();
		if (busy) return;
		hideAlert(form);
		if (!validateForm()) return;
		busy = true;
		setLoading(submit, true);
		const email = value(form, 'email');
		const password = (form.elements.namedItem('password') as HTMLInputElement).value;
		try {
			if (mode === 'sign-up') {
				const firstName = value(form, 'firstName');
				const lastName = value(form, 'lastName');
				if (firstName || lastName) sessionStorage.setItem(PENDING_NAME_KEY, JSON.stringify({ firstName, lastName }));
				trackAfterAuth({ name: 'signed_up', props: { method: 'email' } });
				handle(await register(email, password, undefined, { returnTo }), form, submit);
			} else {
				trackAfterAuth({ name: 'signed_in', props: { method: 'email' } });
				handle(await login(email, password, { returnTo }), form, submit);
			}
		} catch (e) {
			reportAuthError(e);
			fail(form, submit);
		}
	});

	// The SDK's error can echo the request (email, code): report only its type.
	function reportAuthError(e: unknown) {
		reportError(new Error(`auth request failed (${e instanceof Error ? e.name : typeof e})`), { area: 'auth' });
	}

	// Google: a plain link to /api/auth/login?idp=google (the browser navigates); just show it's working.
	google?.addEventListener('click', () => {
		trackAfterAuth({ name: mode === 'sign-up' ? 'signed_up' : 'signed_in', props: { method: 'google' } });
		setLoading(google, true);
	});
	// Coming back with the browser's back button restores the page from cache: reset the spinner.
	window.addEventListener('pageshow', () => setLoading(google, false));

	if (verifyForm) {
		const validateCode = wireValidation(verifyForm);
		const verifyButton = verifyForm.querySelector<HTMLButtonElement>('button[type="submit"]');
		verifyForm.addEventListener('submit', async (e) => {
			e.preventDefault();
			if (busy) return;
			hideAlert(verifyForm);
			if (!validateCode()) return;
			busy = true;
			setLoading(verifyButton, true);
			try {
				trackAfterAuth(
					{ name: mode === 'sign-up' ? 'signed_up' : 'signed_in', props: { method: 'email' } },
					{ name: 'email_verified', props: {} },
				);
				handle(await verifyEmail(value(verifyForm, 'code')), verifyForm, verifyButton);
			} catch (e) {
				reportAuthError(e);
				fail(verifyForm, verifyButton);
			}
		});
		verifyForm.querySelector('[data-verify-back]')?.addEventListener('click', () => {
			verifyForm.hidden = true;
			form.hidden = false;
			(form.elements.namedItem('email') as HTMLInputElement | null)?.focus();
		});
	}

	// Already signed in? Say so instead of letting Wix answer ALREADY_LOGGED_IN.
	subscribeMember(() => {
		const { loading, loggedIn } = getMemberState();
		if (!loading && loggedIn && !busy) {
			showAlert(form, 'info', 'You’re already signed in.', '<a class="text-link text-link--body" href="/account">Go to your account</a>');
		}
	});
}
