/**
 * Sign in / create account form controller (UI only, plan 03).
 *
 * - Rules come from `data-rule` on each control (space-separated):
 *   required · email · password-strength · match:<input id> · checked · max:<n>
 *   Messages can be overridden with `data-msg-<rule>`; `data-label` names the field in messages.
 * - Errors show on blur once a field is touched, and for every field on submit (focus moves to
 *   the first invalid one). Fixing a field clears its error as the shopper types.
 * - A valid submit (or the Google button) shows the loading state, then an honest alert from the
 *   form's `data-not-connected` text. Nothing is sent: no fetch, no navigation.
 *   Wiring to @wix/astro's /api/auth/* routes replaces `pretendSubmit` in a later plan.
 */

type Control = HTMLInputElement;

const FAKE_DELAY_MS = 900;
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

function setLoading(button: HTMLButtonElement | null, loading: boolean) {
	if (!button) return;
	button.classList.toggle('is-loading', loading);
	button.disabled = loading;
	if (loading) button.setAttribute('aria-busy', 'true');
	else button.removeAttribute('aria-busy');
}

export function initAuthForm(form: HTMLFormElement) {
	const controls = [...form.querySelectorAll<Control>('[data-rule]')];
	const touched = new Set<Control>();
	const alert = form.querySelector<HTMLElement>('[data-alert]');
	const alertText = alert?.querySelector<HTMLElement>('[data-alert-text]');
	const submit = form.querySelector<HTMLButtonElement>('button[type="submit"]');
	const google = form.querySelector<HTMLButtonElement>('[data-google]');
	let busy = false;

	const check = (c: Control) => {
		const message = validate(c, form);
		showError(c, message);
		return message === '';
	};
	// Controls that depend on this one (confirm password ← password).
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
	}

	// Stand-in for the real request: loading, then an honest "not connected" alert.
	const pretendSubmit = (button: HTMLButtonElement | null) => {
		busy = true;
		if (alert) alert.hidden = true;
		setLoading(button, true);
		window.setTimeout(() => {
			setLoading(button, false);
			busy = false;
			if (alert && alertText) {
				alertText.textContent = form.dataset.notConnected ?? 'This isn’t connected yet. Nothing was sent.';
				alert.hidden = false;
			}
		}, FAKE_DELAY_MS);
	};

	form.addEventListener('submit', (e) => {
		e.preventDefault();
		if (busy) return;
		controls.forEach((c) => touched.add(c));
		const invalid = controls.filter((c) => !check(c));
		if (invalid.length) {
			if (alert) alert.hidden = true;
			invalid[0].focus();
			return;
		}
		pretendSubmit(submit);
	});

	google?.addEventListener('click', () => {
		if (!busy) pretendSubmit(google);
	});

	// Hints start visible on empty fields.
	controls.forEach((c) => {
		const hint = document.getElementById(`${c.id}-hint`);
		if (hint) hint.hidden = c.value !== '';
	});
}
