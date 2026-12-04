/**
 * React twin of SearchField.astro. Keeps its own draft; `onSearch` runs on Enter or the button,
 * and Esc clears the box (and the search, when one is applied).
 */
import { useEffect, useId, useState, type FormEvent, type KeyboardEvent } from 'react';
import { cx } from '../variants';
import { Icon } from './Icon';

export interface SearchFieldProps {
	label: string;
	placeholder?: string;
	name?: string;
	/** The applied search; the box resets to it when it changes from outside. */
	value: string;
	onSearch: (term: string) => void;
	className?: string;
}

export function SearchField({ label, placeholder = 'Search', name = 'q', value, onSearch, className }: SearchFieldProps) {
	const id = useId();
	const [draft, setDraft] = useState(value);
	useEffect(() => setDraft(value), [value]);

	const submit = (e: FormEvent) => {
		e.preventDefault();
		onSearch(draft.trim());
	};
	const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
		if (e.key !== 'Escape') return;
		e.preventDefault();
		setDraft('');
		if (value) onSearch('');
	};

	return (
		<form role="search" method="get" className={cx('search-field', className)} onSubmit={submit}>
			<label htmlFor={id} className="visually-hidden">
				{label}
			</label>
			<input
				id={id}
				type="search"
				name={name}
				value={draft}
				placeholder={placeholder}
				maxLength={100}
				autoComplete="off"
				className="search-field__input"
				onChange={(e) => setDraft(e.target.value)}
				onKeyDown={onKeyDown}
			/>
			<button type="submit" className="search-field__btn" aria-label="Search">
				<Icon name="search" />
			</button>
		</form>
	);
}
