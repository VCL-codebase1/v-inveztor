"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Modal } from "@/components/portal/ui/Modal";
import { toast } from "@/lib/portal/toast";
import { vendorPortalActions } from "@/lib/vendor-portal/store";
import type { InvoiceItem, PrincipalItem } from "@/lib/vendor-portal/types";
import { InvoiceDetailsSection } from "./modal/InvoiceDetailsSection";
import { PrincipalTermsSection } from "./modal/PrincipalTermsSection";
import { GoodsServicesSection } from "./modal/GoodsServicesSection";
import { InvoiceDocumentsSection } from "./modal/InvoiceDocumentsSection";
import { InvoiceFinancialSummary } from "./modal/InvoiceFinancialSummary";

export interface SubmitInvoiceModalProps {
  open: boolean;
  onClose: () => void;
  principals: PrincipalItem[];
  exchangeRate?: number;
  onSuccess?: (invoice: InvoiceItem) => void;
}

const CURRENCY_OPTIONS = [
  { label: "Naira (₦)", value: "NGN" },
  { label: "US dollars ($)", value: "USD" },
];

const INVOICE_CLASS_OPTIONS = [
  { label: "Starter (up to ₦2M)", value: "starter" },
  { label: "Standard (₦2M to ₦10M)", value: "standard" },
  { label: "Premium (₦10M to ₦20M)", value: "premium" },
  { label: "High ticket (above ₦20M)", value: "high_ticket" },
];

const PAYMENT_TERMS_OPTIONS = [
  { label: "15 days", value: "15 days" },
  { label: "30 days", value: "30 days" },
  { label: "45 days", value: "45 days" },
  { label: "60 days", value: "60 days" },
  { label: "90 days", value: "90 days" },
];

export function SubmitInvoiceModal({
  open,
  onClose,
  principals,
  exchangeRate = 1330.0,
  onSuccess,
}: SubmitInvoiceModalProps) {
  const [invoiceNumber, setInvoiceNumber] = useState("");
  const [invoiceDate, setInvoiceDate] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [poNumber, setPoNumber] = useState("");
  const [grnNumber, setGrnNumber] = useState("");
  const [currency, setCurrency] = useState<"NGN" | "USD">("NGN");
  const [amountInDollars, setAmountInDollars] = useState("");
  const [amountInNaira, setAmountInNaira] = useState("");
  const [invoiceClass, setInvoiceClass] = useState("starter");
  const [selectedPrincipalId, setSelectedPrincipalId] = useState("");
  const [paymentTerms, setPaymentTerms] = useState("15 days");
  const [goodsDescription, setGoodsDescription] = useState("");
  const [deliveryDate, setDeliveryDate] = useState("");

  const [invoiceFile, setInvoiceFile] = useState<File | null>(null);
  const [deliveryNoteFile, setDeliveryNoteFile] = useState<File | null>(null);

  const [isAgreed, setIsAgreed] = useState(false);
  const [signerFullName, setSignerFullName] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Default to the first approved principal once the list is available.
  const effectivePrincipalId =
    selectedPrincipalId ||
    (principals.find((p) => p.status === "approved") ?? principals[0])?.id ||
    "";

  // USD amounts auto-convert to naira.
  useEffect(() => {
    if (currency !== "USD") return;
    const numUsd = parseFloat(amountInDollars.replace(/,/g, "")) || 0;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setAmountInNaira(numUsd > 0 ? Math.round(numUsd * exchangeRate).toLocaleString() : "");
  }, [currency, amountInDollars, exchangeRate]);

  // 15d / 30d = 2.85%, 45d = 4.5%, 60d = 5.7%, 90d = 8.5%
  const discountRatePercent = (() => {
    if (paymentTerms.includes("15") || paymentTerms.includes("30")) return 2.85;
    if (paymentTerms.includes("45")) return 4.5;
    if (paymentTerms.includes("60")) return 5.7;
    if (paymentTerms.includes("90")) return 8.5;
    return 2.85;
  })();

  const numericNaira = parseFloat(amountInNaira.replace(/,/g, "")) || 0;
  const advanceRatePercent = 80;
  const financedAmount = Math.round(numericNaira * (advanceRatePercent / 100));
  // Platform fee: 1% of financed + 7.5% VAT on the fee
  const platformFee = Math.round(financedAmount * 0.01 * 1.075);
  const discountAmount = Math.round(financedAmount * (discountRatePercent / 100));
  const netPayout = financedAmount - platformFee - discountAmount;
  const isHighTicket = invoiceClass === "high_ticket" || numericNaira > 20_000_000;

  const selectedPrincipal = principals.find((p) => p.id === effectivePrincipalId);

  const resetForm = () => {
    setInvoiceNumber("");
    setInvoiceDate("");
    setDueDate("");
    setPoNumber("");
    setGrnNumber("");
    setCurrency("NGN");
    setAmountInDollars("");
    setAmountInNaira("");
    setInvoiceClass("starter");
    setPaymentTerms("15 days");
    setGoodsDescription("");
    setDeliveryDate("");
    setInvoiceFile(null);
    setDeliveryNoteFile(null);
    setIsAgreed(false);
    setSignerFullName("");
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();

    if (!effectivePrincipalId) return toast.error("Please select an approved corporate principal");
    if (!invoiceNumber.trim()) return toast.error("Please enter the invoice number");
    if (!invoiceDate) return toast.error("Please enter the invoice date");
    if (!dueDate) return toast.error("Please enter the invoice due date");
    if (!poNumber.trim()) return toast.error("Please enter the Purchase Order (PO) number");
    if (numericNaira <= 0) return toast.error("Please enter a valid invoice amount");
    if (!invoiceFile) return toast.error("Please upload the acknowledged invoice document");
    if (!isAgreed || !signerFullName.trim()) {
      return toast.error("Please confirm accuracy and enter your full name");
    }

    setSubmitting(true);
    const trimmedNumber = invoiceNumber.trim();
    const invoice: InvoiceItem = {
      id: `inv-${trimmedNumber.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
      invoiceNumber: trimmedNumber,
      vendorId: "vendor-demo",
      principalId: effectivePrincipalId,
      principalName: selectedPrincipal?.name ?? "Principal",
      poNumber: poNumber.trim(),
      grnNumber: grnNumber.trim() || undefined,
      currency,
      exchangeRate: String(currency === "USD" ? exchangeRate : 1),
      amountInNaira: String(numericNaira),
      amountInDollars:
        currency === "USD"
          ? String(parseFloat(amountInDollars.replace(/,/g, "")) || 0)
          : undefined,
      invoiceClass,
      paymentTerms,
      discountRatePercent: String(discountRatePercent),
      advanceRatePercent: String(advanceRatePercent),
      financedAmount: String(financedAmount),
      platformFee: String(platformFee),
      discountAmount: String(discountAmount),
      netPayout: String(netPayout),
      issueDate: invoiceDate,
      dueDate,
      deliveryDate: deliveryDate || undefined,
      goodsDescription: goodsDescription.trim() || undefined,
      invoiceDocumentUrl: invoiceFile.name,
      deliveryNoteUrl: deliveryNoteFile?.name,
      declarationSigner: signerFullName.trim(),
      status: "pending_principal_confirmation",
      createdAt: new Date().toISOString(),
    };

    vendorPortalActions.addInvoice(invoice);
    toast.success(`Invoice ${trimmedNumber} submitted for principal confirmation`);
    onSuccess?.(invoice);
    setSubmitting(false);
    handleClose();
  };

  const principalOptions = principals.map((p) => ({
    label: `${p.name}${p.rcNumber ? ` (${p.rcNumber})` : ""}`,
    value: p.id,
  }));

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title={
        <span className="font-jakarta text-lg font-bold tracking-wide sm:text-xl">
          Submit an invoice
        </span>
      }
      width={580}
      persistent
      className="font-jakarta"
    >
      <p className="mb-5 text-xs leading-relaxed text-[#64748B] dark:text-slate-400">
        Fill in everything below. The principal confirms 100% of the invoice
        before it can go to auction.
      </p>

      <form onSubmit={handleSubmit} className="space-y-4">
        <InvoiceDetailsSection
          invoiceNumber={invoiceNumber}
          onInvoiceNumberChange={setInvoiceNumber}
          invoiceDate={invoiceDate}
          onInvoiceDateChange={setInvoiceDate}
          dueDate={dueDate}
          onDueDateChange={setDueDate}
          poNumber={poNumber}
          onPoNumberChange={setPoNumber}
          grnNumber={grnNumber}
          onGrnNumberChange={setGrnNumber}
          currency={currency}
          onCurrencyChange={setCurrency}
          amountInDollars={amountInDollars}
          onAmountInDollarsChange={setAmountInDollars}
          amountInNaira={amountInNaira}
          onAmountInNairaChange={setAmountInNaira}
          exchangeRate={exchangeRate}
          invoiceClass={invoiceClass}
          onInvoiceClassChange={setInvoiceClass}
          currencyOptions={CURRENCY_OPTIONS}
          invoiceClassOptions={INVOICE_CLASS_OPTIONS}
        />

        <PrincipalTermsSection
          selectedPrincipalId={effectivePrincipalId}
          onPrincipalIdChange={setSelectedPrincipalId}
          principalOptions={principalOptions}
          principalsCount={principals.length}
          paymentTerms={paymentTerms}
          onPaymentTermsChange={setPaymentTerms}
          paymentTermsOptions={PAYMENT_TERMS_OPTIONS}
          discountRatePercent={discountRatePercent}
        />

        <GoodsServicesSection
          goodsDescription={goodsDescription}
          onGoodsDescriptionChange={setGoodsDescription}
          deliveryDate={deliveryDate}
          onDeliveryDateChange={setDeliveryDate}
        />

        <InvoiceDocumentsSection
          invoiceFile={invoiceFile}
          onInvoiceFileChange={setInvoiceFile}
          deliveryNoteFile={deliveryNoteFile}
          onDeliveryNoteFileChange={setDeliveryNoteFile}
        />

        <InvoiceFinancialSummary
          invoiceNumber={invoiceNumber}
          principalName={selectedPrincipal?.name}
          numericNaira={numericNaira}
          paymentTerms={paymentTerms}
          poNumber={poNumber}
          dueDate={dueDate}
          discountRatePercent={discountRatePercent}
          financedAmount={financedAmount}
          platformFee={platformFee}
          discountAmount={discountAmount}
          netPayout={netPayout}
          isHighTicket={isHighTicket}
          isAgreed={isAgreed}
          onAgreeChange={setIsAgreed}
          signerFullName={signerFullName}
          onSignerFullNameChange={setSignerFullName}
        />

        <div className="flex flex-col-reverse items-stretch justify-end gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center dark:border-slate-800">
          <button
            type="button"
            disabled={submitting}
            onClick={handleClose}
            className="shadow-btn-glow h-11 min-w-28 cursor-pointer rounded-xl border border-[#0D2242] bg-white px-5 text-xs font-bold text-[#0D2242] transition-all hover:bg-[#EEF2F9]/60 active:scale-[0.98] sm:h-10 dark:border-[#4DB69D] dark:bg-slate-800 dark:text-[#4DB69D] dark:hover:bg-slate-700"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="shadow-btn-glow h-11 min-w-44 cursor-pointer rounded-xl bg-portal-navy px-6 text-xs font-bold text-white transition-all hover:opacity-95 active:scale-[0.98] disabled:opacity-50 sm:h-10"
          >
            {submitting ? "Submitting..." : "Submit for confirmation"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
