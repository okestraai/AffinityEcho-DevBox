import { REGIONS } from '../../constants/geo';

interface Props {
  // Continent codes (AF, AN, AS, EU, NA, OC, SA).
  value: string[];
  onChange: (codes: string[]) => void;
  label?: string;
}

// Toggle buttons for the seven continents a geofence can use.
export function RegionChips({ value, onChange, label = 'Regions' }: Props) {
  const selected = new Set(value);
  const toggle = (code: string) =>
    onChange(
      selected.has(code)
        ? value.filter(c => c !== code)
        : REGIONS.map(r => r.code).filter(c => c === code || selected.has(c)),
    );

  return (
    <fieldset>
      <legend className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">{label}</legend>
      <div className="flex flex-wrap gap-1.5">
        {REGIONS.map(r => {
          const on = selected.has(r.code);
          return (
            <button
              key={r.code}
              type="button"
              aria-pressed={on}
              onClick={() => toggle(r.code)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors min-h-[32px] ${
                on
                  ? 'bg-purple-600 text-white border-purple-600'
                  : 'bg-white text-gray-700 border-gray-200 hover:border-purple-300'
              }`}
            >
              {r.name}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
