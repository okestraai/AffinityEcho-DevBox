import { useMemo, useState } from 'react';
import { X } from 'lucide-react';
import { countryName, countryOptions } from '../../constants/countries';

interface Props {
  // ISO alpha-2 codes; empty means every country.
  value: string[];
  onChange: (codes: string[]) => void;
  label?: string;
}

const MAX_RESULTS = 8;

// Search-and-pick list of countries shown as removable chips. No selection means "All countries".
export function CountryMultiSelect({ value, onChange, label = 'Countries' }: Props) {
  const [query, setQuery] = useState('');
  const options = useMemo(() => countryOptions(), []);
  const selected = new Set(value);

  const q = query.trim().toLowerCase();
  const matches = q
    ? options
        .filter(o => !selected.has(o.code) && (o.name.toLowerCase().includes(q) || o.code.toLowerCase() === q))
        .slice(0, MAX_RESULTS)
    : [];

  const add = (code: string) => {
    onChange([...value, code].sort());
    setQuery('');
  };
  const remove = (code: string) => onChange(value.filter(c => c !== code));

  return (
    <div>
      <label htmlFor="country-multiselect" className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">
        {label}
      </label>
      <div className="flex flex-wrap gap-1.5 mb-2" aria-live="polite">
        {value.length === 0 ? (
          <span className="text-xs text-gray-500 bg-gray-100 rounded-full px-2.5 py-1">All countries</span>
        ) : (
          value.map(code => (
            <span key={code} className="inline-flex items-center gap-1 text-xs font-medium text-purple-700 bg-purple-50 border border-purple-200 rounded-full pl-2.5 pr-1 py-0.5">
              {countryName(code)}
              <button
                type="button"
                onClick={() => remove(code)}
                aria-label={`Remove ${countryName(code)}`}
                className="p-0.5 rounded-full hover:bg-purple-100"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          ))
        )}
      </div>
      <input
        id="country-multiselect"
        value={query}
        onChange={e => setQuery(e.target.value)}
        onKeyDown={e => {
          if (e.key === 'Enter' && matches[0]) {
            e.preventDefault();
            add(matches[0].code);
          }
        }}
        placeholder="Search to add a country…"
        autoComplete="off"
        className="w-full px-3 py-2.5 text-sm rounded-xl border border-gray-200 bg-gray-50 focus:outline-none focus:ring-2 focus:ring-purple-300"
      />
      {matches.length > 0 && (
        <ul role="listbox" aria-label="Matching countries" className="mt-1 border border-gray-200 rounded-xl bg-white shadow-sm max-h-48 overflow-y-auto">
          {matches.map(o => (
            <li key={o.code} role="option" aria-selected={false}>
              <button
                type="button"
                onClick={() => add(o.code)}
                className="w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-purple-50"
              >
                {o.name} <span className="text-gray-400">{o.code}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-1.5 text-xs text-gray-500">
        Only members in these countries see this forum and its topics. Leave empty for everyone.
      </p>
    </div>
  );
}
