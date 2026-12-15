interface LandFiltersProps {
  cities: { city: string; _count: { city: number } }[];
  selectedCity?: string;
  minPrice?: string;
  maxPrice?: string;
  minArea?: string;
  maxArea?: string;
  searchDefault?: string;
}

export function LandFilters({
  cities,
  selectedCity,
  minPrice,
  maxPrice,
  minArea,
  maxArea,
  searchDefault,
}: LandFiltersProps) {
  return (
    <form method="GET" className="space-y-6 rounded-md border border-border bg-surface p-6">
      <div>
        <label htmlFor="search" className="mb-1 block text-sm font-medium text-text-primary">
          Search
        </label>
        <input
          id="search"
          name="search"
          type="search"
          defaultValue={searchDefault || ""}
          placeholder="Locality, Estate, or Project..."
          autoComplete="off"
          className="w-full rounded-lg border border-border px-4 py-3 text-sm text-text-primary focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20"
        />
      </div>

      <div>
        <label htmlFor="city" className="mb-1 block text-sm font-medium text-text-primary">
          City
        </label>
        <select
          id="city"
          name="city"
          defaultValue={selectedCity || ""}
          className="w-full rounded-lg border border-border px-4 py-3 text-sm text-text-primary focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20"
        >
          <option value="">All cities</option>
          {cities.map((c) => (
            <option key={c.city} value={c.city}>
              {c.city} ({c._count.city})
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2">
        <div>
          <label htmlFor="minPrice" className="mb-1 block text-sm font-medium text-text-primary">
            Min price
          </label>
          <input
            id="minPrice"
            name="minPrice"
            type="number"
            defaultValue={minPrice || ""}
            placeholder="0"
            className="w-full rounded-lg border border-border px-4 py-3 text-sm text-text-primary focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20"
          />
        </div>
        <div>
          <label htmlFor="maxPrice" className="mb-1 block text-sm font-medium text-text-primary">
            Max price
          </label>
          <input
            id="maxPrice"
            name="maxPrice"
            type="number"
            defaultValue={maxPrice || ""}
            placeholder="Any"
            className="w-full rounded-lg border border-border px-4 py-3 text-sm text-text-primary focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2">
        <div>
          <label htmlFor="minArea" className="mb-1 block text-sm font-medium text-text-primary">
            Min area (ft²)
          </label>
          <input
            id="minArea"
            name="minArea"
            type="number"
            defaultValue={minArea || ""}
            placeholder="0"
            className="w-full rounded-lg border border-border px-4 py-3 text-sm text-text-primary focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20"
          />
        </div>
        <div>
          <label htmlFor="maxArea" className="mb-1 block text-sm font-medium text-text-primary">
            Max area (ft²)
          </label>
          <input
            id="maxArea"
            name="maxArea"
            type="number"
            defaultValue={maxArea || ""}
            placeholder="Any"
            className="w-full rounded-lg border border-border px-4 py-3 text-sm text-text-primary focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20"
          />
        </div>
      </div>

      <button
        type="submit"
        className="touch-target w-full rounded-lg bg-accent-400 px-4 py-3 text-sm font-medium text-white hover:bg-accent-500"
      >
        Apply filters
      </button>
    </form>
  );
}
