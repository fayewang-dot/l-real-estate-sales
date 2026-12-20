"use client";

import type { Listing } from "@/types/listing";
import { OfferPdfImport } from "@/components/listing/OfferPdfImport";

type ListingFormData = Pick<
  Listing,
  | "propertyAddress"
  | "apartmentNumber"
  | "vendorName"
  | "vendorEmail"
  | "vendorPhone"
  | "vendorSolicitor"
  | "buyerName"
  | "buyerEmail"
  | "purchasePrice"
  | "advertisingFee"
  | "depositAmount"
  | "settlementDate"
  | "unconditionalDate"
  | "commission"
>;

export function listingToFormData(listing: Listing): ListingFormData {
  return {
    propertyAddress: listing.propertyAddress,
    apartmentNumber: listing.apartmentNumber,
    vendorName: listing.vendorName,
    vendorEmail: listing.vendorEmail,
    vendorPhone: listing.vendorPhone,
    vendorSolicitor: listing.vendorSolicitor,
    buyerName: listing.buyerName,
    buyerEmail: listing.buyerEmail,
    purchasePrice: listing.purchasePrice,
    advertisingFee: listing.advertisingFee,
    depositAmount: listing.depositAmount,
    settlementDate: listing.settlementDate,
    unconditionalDate: listing.unconditionalDate,
    commission: listing.commission,
  };
}

export function formDataToListingFields(
  data: ListingFormData
): Pick<
  Listing,
  | "propertyAddress"
  | "apartmentNumber"
  | "vendorName"
  | "vendorEmail"
  | "vendorPhone"
  | "vendorSolicitor"
  | "buyerName"
  | "buyerEmail"
  | "purchasePrice"
  | "advertisingFee"
  | "depositAmount"
  | "settlementDate"
  | "unconditionalDate"
  | "commission"
> {
  return {
    propertyAddress: data.propertyAddress,
    apartmentNumber: data.apartmentNumber,
    vendorName: data.vendorName,
    vendorEmail: data.vendorEmail,
    vendorPhone: data.vendorPhone,
    vendorSolicitor: data.vendorSolicitor,
    buyerName: data.buyerName,
    buyerEmail: data.buyerEmail,
    purchasePrice: data.purchasePrice,
    advertisingFee: data.advertisingFee,
    depositAmount: data.depositAmount,
    settlementDate: data.settlementDate,
    unconditionalDate: data.unconditionalDate,
    commission: data.commission,
  };
}

export function ListingForm({
  data,
  onChange,
}: {
  data: ListingFormData;
  onChange: (data: ListingFormData) => void;
}) {
  const set = (key: keyof ListingFormData, value: string) =>
    onChange({ ...data, [key]: value });

  return (
    <div className="space-y-6">
      <section className="grid gap-4 sm:grid-cols-2">
        <p className="sm:col-span-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
          Vendor & authority / 房东与代理
        </p>
        <div className="sm:col-span-2">
          <label className="label">Property address</label>
          <input
            className="input"
            value={data.propertyAddress}
            onChange={(e) => set("propertyAddress", e.target.value)}
          />
        </div>
        <div>
          <label className="label">Apartment / lot no.</label>
          <input
            className="input"
            value={data.apartmentNumber}
            onChange={(e) => set("apartmentNumber", e.target.value)}
            placeholder="e.g. 1205 — used in buyer email bank reference"
          />
        </div>
        <div>
          <label className="label">Vendor name</label>
          <input
            className="input"
            value={data.vendorName}
            onChange={(e) => set("vendorName", e.target.value)}
          />
        </div>
        <div>
          <label className="label">Vendor email</label>
          <input
            type="email"
            className="input"
            value={data.vendorEmail}
            onChange={(e) => set("vendorEmail", e.target.value)}
          />
        </div>
        <div>
          <label className="label">Vendor phone</label>
          <input
            className="input"
            value={data.vendorPhone}
            onChange={(e) => set("vendorPhone", e.target.value)}
          />
        </div>
        <div>
          <label className="label">Vendor solicitor</label>
          <input
            className="input"
            value={data.vendorSolicitor}
            onChange={(e) => set("vendorSolicitor", e.target.value)}
          />
        </div>
        <div>
          <label className="label">Advertising fee</label>
          <input
            className="input"
            value={data.advertisingFee}
            onChange={(e) => set("advertisingFee", e.target.value)}
            placeholder="$2,500.00 including GST"
          />
        </div>
        <div>
          <label className="label">Commission (as on authority)</label>
          <input
            className="input"
            value={data.commission}
            onChange={(e) => set("commission", e.target.value)}
            placeholder="2.20% including GST"
          />
        </div>
      </section>

      <div className="border-t border-surface-border" aria-hidden />

      <section className="grid gap-4 sm:grid-cols-2">
        <p className="sm:col-span-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
          Sale & buyers / 成交与买家
        </p>

        <OfferPdfImport
          onApply={(fields) =>
            onChange({
              ...data,
              ...(fields.purchasePrice !== undefined && {
                purchasePrice: fields.purchasePrice,
              }),
              ...(fields.depositAmount !== undefined && {
                depositAmount: fields.depositAmount,
              }),
              ...(fields.settlementDate !== undefined && {
                settlementDate: fields.settlementDate,
              }),
              ...(fields.unconditionalDate !== undefined && {
                unconditionalDate: fields.unconditionalDate,
              }),
              ...(fields.buyerName !== undefined && {
                buyerName: fields.buyerName,
              }),
              ...(fields.buyerEmail !== undefined && {
                buyerEmail: fields.buyerEmail,
              }),
            })
          }
        />

        <div>
          <label className="label">Purchase price</label>
          <input
            className="input"
            value={data.purchasePrice}
            onChange={(e) => set("purchasePrice", e.target.value)}
            placeholder="$320,000"
          />
        </div>
        <div>
          <label className="label">Deposit amount</label>
          <input
            className="input"
            value={data.depositAmount}
            onChange={(e) => set("depositAmount", e.target.value)}
          />
        </div>
        <div>
          <label className="label">Settlement date</label>
          <input
            type="date"
            className="input"
            value={data.settlementDate}
            onChange={(e) => set("settlementDate", e.target.value)}
          />
        </div>
        <div>
          <label className="label">Unconditional date</label>
          <input
            type="date"
            className="input"
            value={data.unconditionalDate}
            onChange={(e) => set("unconditionalDate", e.target.value)}
          />
        </div>
        <div className="sm:col-span-2">
          <label className="label">Buyer email</label>
          <input
            type="email"
            className="input"
            value={data.buyerEmail}
            onChange={(e) => set("buyerEmail", e.target.value)}
            placeholder="buyer@example.com"
          />
          <p className="mt-1 text-xs text-slate-500">
            Extracted from the signed offer when available; review before saving.
            You can also enter it manually.
          </p>
        </div>
        {data.buyerName ? (
          <div className="sm:col-span-2">
            <p className="text-xs text-slate-500">
              Purchaser from contract (for templates):{" "}
              <span className="font-medium text-slate-800">{data.buyerName}</span>
            </p>
          </div>
        ) : null}
      </section>
    </div>
  );
}
