"use client";

import { useState } from "react";
import { api } from "@/lib/api-client";
import { FormBanner } from "@/components/shared/FormFeedback";
import { useAuth } from "@/lib/auth-context";
import {
  REQUEST_PROPERTY_TYPES,
  REQUEST_PURPOSES,
  REQUEST_PRICE_PERIODS,
  REQUEST_PLOT_UNITS,
  PROPERTY_TYPE_LABELS,
  PURPOSE_LABELS,
  PRICE_PERIOD_LABELS,
  PLOT_UNIT_LABELS,
  type PropertyRequestPublic,
} from "@/lib/requests";

const inputCls =
  "min-h-touch w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-text-primary focus:border-primary-600 focus:outline-none focus:ring-2 focus:ring-primary-600/15";
const labelCls = "mb-1 block text-sm font-medium text-text-primary";

interface Props {
  initial?: PropertyRequestPublic | null;
  mode?: "create" | "edit";
  onSaved?: (request: PropertyRequestPublic) => void;
  onCancel?: () => void;
}

function initialFeatures(value: string[] | undefined): string {
  return (value ?? []).join(", ");
}

export function RequestForm({ initial, mode = "create", onSaved, onCancel }: Props) {
  const { user } = useAuth();
  const hasPhone = !!user?.phone;
  const [title, setTitle] = useState(initial?.title ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [propertyType, setPropertyType] = useState(initial?.propertyType ?? "APARTMENT");
  const [listingPurpose, setListingPurpose] = useState(initial?.listingPurpose ?? "FOR_RENT_LONG_TERM");
  const [subType, setSubType] = useState(initial?.subType ?? "");
  const [pricePeriod, setPricePeriod] = useState(initial?.pricePeriod ?? "PER_MONTH");
  const [minPrice, setMinPrice] = useState(initial?.minPrice != null ? String(initial.minPrice) : "");
  const [maxPrice, setMaxPrice] = useState(initial?.maxPrice != null ? String(initial.maxPrice) : "");
  const [currency, setCurrency] = useState(initial?.currency ?? "KES");
  const [city, setCity] = useState(initial?.city ?? "");
  const [region, setRegion] = useState(initial?.region ?? "");
  const [neighbourhood, setNeighbourhood] = useState(initial?.neighbourhood ?? "");
  const [bedrooms, setBedrooms] = useState(initial?.bedrooms != null ? String(initial.bedrooms) : "");
  const [bathrooms, setBathrooms] = useState(initial?.bathrooms != null ? String(initial.bathrooms) : "");
  const [plotSize, setPlotSize] = useState(initial?.plotSize != null ? String(initial.plotSize) : "");
  const [plotSizeUnit, setPlotSizeUnit] = useState(initial?.plotSizeUnit ?? "SQFT");
  const [features, setFeatures] = useState(initialFeatures(initial?.features));
  const [notifyEmail, setNotifyEmail] = useState(initial?.notifyEmail ?? true);
  const [notifySms, setNotifySms] = useState(initial?.notifySms ?? false);
  const [notifyWhatsApp, setNotifyWhatsApp] = useState(initial?.notifyWhatsApp ?? false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (saving) return;
    setError(null);
    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        description: description.trim(),
        propertyType,
        listingPurpose,
        subType: subType.trim() || null,
        pricePeriod,
        minPrice: minPrice.trim() === "" ? null : Number(minPrice),
        maxPrice: maxPrice.trim() === "" ? null : Number(maxPrice),
        currency: currency.trim().toUpperCase() || "KES",
        city: city.trim(),
        region: region.trim() || null,
        neighbourhood: neighbourhood.trim() || null,
        country: "Kenya",
        bedrooms: bedrooms.trim() === "" ? null : Number(bedrooms),
        bathrooms: bathrooms.trim() === "" ? null : Number(bathrooms),
        plotSize: plotSize.trim() === "" ? null : Number(plotSize),
        plotSizeUnit,
        features: features
          .split(",")
          .map((f) => f.trim())
          .filter(Boolean),
        notifyEmail,
        notifySms: hasPhone && notifySms,
        notifyWhatsApp: hasPhone && notifyWhatsApp,
      };
      const res =
        mode === "edit" && initial
          ? await api.patch<{ request: PropertyRequestPublic }>(`/api/my/property-requests/${initial.id}`, payload)
          : await api.post<{ request: PropertyRequestPublic }>("/api/my/property-requests", payload);
      if (res.error || !res.data?.request) throw new Error(res.error || "Could not save the request.");
      onSaved?.(res.data.request);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save the request.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-5 rounded-xl border border-border bg-surface p-5 sm:p-6">
      {error && <FormBanner variant="error">{error}</FormBanner>}

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block sm:col-span-2">
          <span className={labelCls}>Title</span>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. 2-bedroom apartment in Kilimani"
            minLength={3}
            maxLength={150}
            required
            className={inputCls}
          />
        </label>

        <label className="block sm:col-span-2">
          <span className={labelCls}>Description</span>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe what you are looking for: layout, condition, amenities, move-in date…"
            minLength={10}
            maxLength={5000}
            rows={5}
            required
            className={inputCls}
          />
          <span className="mt-1 block text-xs text-text-secondary">
            Do not include phone numbers or email addresses. Replies come through the site.
          </span>
        </label>

        <label className="block">
          <span className={labelCls}>Property type</span>
          <select value={propertyType} onChange={(e) => setPropertyType(e.target.value)} className={inputCls}>
            {REQUEST_PROPERTY_TYPES.map((t) => (
              <option key={t} value={t}>{PROPERTY_TYPE_LABELS[t]}</option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className={labelCls}>Purpose</span>
          <select value={listingPurpose} onChange={(e) => setListingPurpose(e.target.value)} className={inputCls}>
            {REQUEST_PURPOSES.map((p) => (
              <option key={p} value={p}>{PURPOSE_LABELS[p]}</option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className={labelCls}>Sub-type (optional)</span>
          <input
            type="text"
            value={subType}
            onChange={(e) => setSubType(e.target.value)}
            placeholder="e.g. Bedsitter, Maisonette, Townhouse"
            maxLength={60}
            className={inputCls}
          />
        </label>

        <label className="block">
          <span className={labelCls}>Price period</span>
          <select value={pricePeriod} onChange={(e) => setPricePeriod(e.target.value)} className={inputCls}>
            {REQUEST_PRICE_PERIODS.map((p) => (
              <option key={p} value={p}>{p === "TOTAL" ? "Total price" : PRICE_PERIOD_LABELS[p]}</option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className={labelCls}>Minimum budget</span>
          <input
            type="number"
            min={0}
            value={minPrice}
            onChange={(e) => setMinPrice(e.target.value)}
            placeholder="e.g. 30000"
            className={inputCls}
          />
        </label>

        <label className="block">
          <span className={labelCls}>Maximum budget</span>
          <input
            type="number"
            min={0}
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            placeholder="e.g. 60000"
            className={inputCls}
          />
          <span className="mt-1 block text-xs text-text-secondary">Enter at least one budget value.</span>
        </label>

        <label className="block">
          <span className={labelCls}>Currency</span>
          <input
            type="text"
            value={currency}
            onChange={(e) => setCurrency(e.target.value.toUpperCase())}
            maxLength={3}
            placeholder="KES"
            className={inputCls}
          />
        </label>

        <label className="block">
          <span className={labelCls}>City / town</span>
          <input
            type="text"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="e.g. Nairobi"
            minLength={2}
            maxLength={80}
            required
            className={inputCls}
          />
        </label>

        <label className="block">
          <span className={labelCls}>Neighbourhood (optional)</span>
          <input
            type="text"
            value={neighbourhood}
            onChange={(e) => setNeighbourhood(e.target.value)}
            placeholder="e.g. Kilimani"
            maxLength={100}
            className={inputCls}
          />
        </label>

        <label className="block">
          <span className={labelCls}>Region / county (optional)</span>
          <input
            type="text"
            value={region}
            onChange={(e) => setRegion(e.target.value)}
            placeholder="e.g. Nairobi County"
            maxLength={80}
            className={inputCls}
          />
        </label>

        <label className="block">
          <span className={labelCls}>Bedrooms</span>
          <input
            type="number"
            min={0}
            max={50}
            value={bedrooms}
            onChange={(e) => setBedrooms(e.target.value)}
            placeholder="e.g. 2"
            className={inputCls}
          />
        </label>

        <label className="block">
          <span className={labelCls}>Bathrooms</span>
          <input
            type="number"
            min={0}
            max={50}
            value={bathrooms}
            onChange={(e) => setBathrooms(e.target.value)}
            placeholder="e.g. 2"
            className={inputCls}
          />
        </label>

        <label className="block">
          <span className={labelCls}>Minimum plot size (optional)</span>
          <input
            type="number"
            min={0}
            step="any"
            value={plotSize}
            onChange={(e) => setPlotSize(e.target.value)}
            placeholder="e.g. 50"
            className={inputCls}
          />
        </label>

        <label className="block">
          <span className={labelCls}>Plot size unit</span>
          <select value={plotSizeUnit} onChange={(e) => setPlotSizeUnit(e.target.value)} className={inputCls}>
            {REQUEST_PLOT_UNITS.map((u) => (
              <option key={u} value={u}>{PLOT_UNIT_LABELS[u]}</option>
            ))}
          </select>
        </label>

        <label className="block sm:col-span-2">
          <span className={labelCls}>Features (optional)</span>
          <input
            type="text"
            value={features}
            onChange={(e) => setFeatures(e.target.value)}
            placeholder="Comma separated: parking, borehole, gated, furnished"
            className={inputCls}
          />
        </label>
      </div>

      <div>
        <p className="mb-2 text-sm font-medium text-text-primary">Notify me when a listing matches</p>
        <div className="flex flex-wrap gap-3">
          {([
            { key: "email", label: "Email", value: notifyEmail, set: setNotifyEmail, locked: false },
            { key: "sms", label: "SMS", value: notifySms, set: setNotifySms, locked: !hasPhone },
            { key: "whatsapp", label: "WhatsApp", value: notifyWhatsApp, set: setNotifyWhatsApp, locked: !hasPhone },
          ]).map((ch) => (
            <label
              key={ch.key}
              className={`inline-flex touch-target items-center gap-2 rounded-lg border border-border bg-surface px-3 py-2 text-sm font-medium ${ch.locked ? "opacity-50" : "cursor-pointer"}`}
            >
              <input
                type="checkbox"
                checked={ch.value}
                disabled={ch.locked}
                onChange={(e) => ch.set(e.target.checked)}
                className="h-4 w-4 accent-primary-600"
              />
              {ch.label}
            </label>
          ))}
        </div>
        {!hasPhone && (
          <p className="mt-2 text-xs text-text-secondary">Add a phone number on your profile to enable SMS and WhatsApp alerts.</p>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border pt-4">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="touch-target rounded-lg border border-border bg-surface px-4 py-2 text-sm font-medium text-text-primary hover:bg-surface-secondary"
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          disabled={saving}
          className="touch-target rounded-lg bg-primary px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-primary-600 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {saving ? "Saving…" : mode === "edit" ? "Save changes" : "Post request"}
        </button>
      </div>
    </form>
  );
}
