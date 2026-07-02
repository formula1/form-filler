import { useEffect, useRef, useState } from "react";
import type { AddressValue } from "../../types";
import { MapPreview } from "./MapPreview";

const EMPTY: AddressValue = {
  type: "map_address",
  street: "", unit: "", city: "", state: "", postal_code: "", country: "",
};

type NominatimResult = {
  display_name: string,
  lat: string,
  lon: string,
  address?: {
    house_number?: string,
    road?: string,
    city?: string, town?: string, village?: string, hamlet?: string,
    state?: string,
    postcode?: string,
    country?: string,
  },
}

async function nominatimSearch(query: string): Promise<NominatimResult[]> {
  const url = new URL("https://nominatim.openstreetmap.org/search");
  url.searchParams.set("format", "jsonv2");
  url.searchParams.set("addressdetails", "1");
  url.searchParams.set("limit", "5");
  url.searchParams.set("q", query);
  const response = await fetch(url);
  if (!response.ok) return [];
  return response.json();
}

/**
 * Structured address fields (the source of truth — most people can
 * type their address from memory) with two OpenStreetMap extras on
 * top: a search box that autofills the fields, and a map preview pin
 * for visual confirmation.
 */
export function AddressField({ value, onChange }: {
  value: AddressValue | undefined,
  onChange: (value: AddressValue) => void,
}) {
  const current = value ?? EMPTY;
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<NominatimResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [locating, setLocating] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    clearTimeout(debounceRef.current);
    if (query.trim().length < 4) {
      setResults([]);
      return;
    }
    debounceRef.current = setTimeout(async () => {
      setSearching(true);
      try {
        setResults(await nominatimSearch(query));
      } catch {
        // Search is best-effort; manual fields still work.
      } finally {
        setSearching(false);
      }
    }, 600);
    return () => clearTimeout(debounceRef.current);
  }, [query]);

  const applyResult = (result: NominatimResult) => {
    const a = result.address ?? {};
    onChange({
      ...current,
      street: [a.house_number, a.road].filter(Boolean).join(" ") || current.street,
      city: a.city || a.town || a.village || a.hamlet || current.city,
      state: a.state || current.state,
      postal_code: a.postcode || current.postal_code,
      country: a.country || current.country,
      lat: Number(result.lat),
      lon: Number(result.lon),
    });
    setQuery("");
    setResults([]);
  };

  // For addresses typed from memory: geocode the current fields just
  // to place the pin, without touching what the user entered.
  const locateOnMap = async () => {
    const queryText = [
      current.street, current.city, current.state, current.postal_code, current.country,
    ].filter(Boolean).join(", ");
    if (!queryText) return;
    setLocating(true);
    try {
      const [first] = await nominatimSearch(queryText);
      if (first) {
        onChange({ ...current, lat: Number(first.lat), lon: Number(first.lon) });
      }
    } catch {
      // Best-effort; the pin is cosmetic.
    } finally {
      setLocating(false);
    }
  };

  const hasPin = typeof current.lat === "number" && typeof current.lon === "number"
    && Number.isFinite(current.lat) && Number.isFinite(current.lon);
  const hasAnyField = Boolean(
    current.street || current.city || current.state || current.postal_code || current.country,
  );

  const field = (key: "street" | "unit" | "city" | "state" | "postal_code" | "country", label: string) => (
    <label className="field">
      <span>{label}</span>
      <input
        type="text"
        value={current[key]}
        onChange={(event) => onChange({ ...current, [key]: event.target.value })}
      />
    </label>
  );

  return (
    <div className="address-field">
      <label className="field">
        <span>Search address (OpenStreetMap)</span>
        <input
          type="search"
          placeholder="Start typing an address…"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </label>
      {searching && <p className="hint">Searching…</p>}
      {results.length > 0 && (
        <ul className="address-results">
          {results.map((result, index) => (
            <li key={index}>
              <button type="button" onClick={() => applyResult(result)}>
                {result.display_name}
              </button>
            </li>
          ))}
        </ul>
      )}
      {field("street", "Street address")}
      {field("unit", "Unit / Apt (if applicable)")}
      <div className="field-row">
        {field("city", "City / Town")}
        {field("state", "State / Province")}
      </div>
      <div className="field-row">
        {field("postal_code", "Postal code")}
        {field("country", "Country")}
      </div>
      {hasPin && <MapPreview lat={current.lat!} lon={current.lon!} />}
      {!hasPin && hasAnyField && (
        <button type="button" onClick={() => void locateOnMap()} disabled={locating}>
          {locating ? "Locating…" : "Show on map"}
        </button>
      )}
      <p className="hint">Address search & map © OpenStreetMap contributors (Nominatim)</p>
    </div>
  );
}
