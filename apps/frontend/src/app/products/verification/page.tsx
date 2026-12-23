"use client";

import { useRef, useState } from "react";
import { DashCard } from "@/components/dashboard/DashCard";
import { Button } from "@/components/ui/Button";
import { FieldError } from "@/components/ui/Field";
import { Pill } from "@/components/ui/Pill";

type DocKey =
  | "cac"
  | "statusReport"
  | "memorandumOfAssociation"
  | "utilityBill"
  | "cacAnnualReturns";

type VerificationDocConfig = {
  key: DocKey;
  title: string;
  subtitle: string;
};

const VERIFICATION_DOCS: VerificationDocConfig[] = [
  {
    key: "cac",
    title: "CAC",
    subtitle: "Certificate of Incorporation issued by the Corporate Affairs Commission",
  },
  {
    key: "statusReport",
    title: "Status Report",
    subtitle: "Latest CAC Status Report showing current directors and shareholders",
  },
  {
    key: "memorandumOfAssociation",
    title: "Memorandum of Association",
    subtitle: "Memorandum and Articles of Association (MEMART)",
  },
  {
    key: "utilityBill",
    title: "Utility Bill for Proof of Address",
    subtitle: "Recent utility bill (electricity, water, or waste) not older than 3 months",
  },
  {
    key: "cacAnnualReturns",
    title: "CAC Annual Returns Report",
    subtitle: "Evidence of up-to-date CAC annual returns filing",
  },
];

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = ["application/pdf", "image/jpeg", "image/png"];

function VerificationUploadCard({ doc }: { doc: VerificationDocConfig }) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  function handleFileChange(file: File | undefined) {
    setError(null);
    if (!file) {
      setSelectedFile(null);
      return;
    }
    if (!ALLOWED_TYPES.includes(file.type)) {
      setError("Only PDF, JPG, or PNG files are accepted.");
      setSelectedFile(null);
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setError("File exceeds the 5 MB limit.");
      setSelectedFile(null);
      return;
    }
    setSelectedFile(file);
    setSubmitted(false);
  }

  async function handleSubmit() {
    if (!selectedFile) {
      setError("Please choose a file before submitting.");
      return;
    }

    setError(null);
    setSubmitting(true);

    try {
      const formData = new FormData();
      formData.append("documentType", doc.key);
      formData.append("file", selectedFile);
      void formData;

      await new Promise((resolve) => setTimeout(resolve, 400));
      setSubmitted(true);
    } catch {
      setError("Unable to upload document right now. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <DashCard>
      <div className="flex items-center justify-between gap-4 max-sm:flex-col max-sm:items-start">
        <div>
          <h2 className="text-[1.15rem] font-semibold text-white">{doc.title}</h2>
          <p className="mt-1 text-[0.825rem] text-[#c5d0d8]/85">{doc.subtitle}</p>
        </div>
        <Pill variant={submitted ? "verified" : "muted"}>
          {submitted ? "Pending admin review" : "Not submitted"}
        </Pill>
      </div>

      <div className="my-3.5 flex min-h-11 flex-wrap items-center gap-3 rounded-[0.55rem] border border-[rgba(45,118,168,0.45)] bg-[#12294d] px-3 py-2">
        <input
          ref={inputRef}
          type="file"
          accept=".pdf,.jpg,.jpeg,.png"
          hidden
          onChange={(e) => handleFileChange(e.target.files?.[0])}
        />
        <button
          type="button"
          className="inline-flex min-h-11 shrink-0 cursor-pointer items-center rounded-[0.3rem] border-0 bg-white px-3 text-[0.78rem] font-semibold text-[#0b1a28]"
          onClick={() => inputRef.current?.click()}
          disabled={submitting}
        >
          Choose File
        </button>
        <span className="min-w-0 flex-1 truncate text-[0.82rem] text-white/82">
          {selectedFile ? selectedFile.name : "no file selected"}
        </span>
      </div>

      {error ? <FieldError className="mb-3">{error}</FieldError> : null}

      <Button
        type="button"
        variant="accent"
        size="md"
        rounded="cta"
        block
        disabled={submitting}
        onClick={handleSubmit}
      >
        {submitting
          ? "Uploading..."
          : submitted
            ? "Submitted — Replace file"
            : "Submit for review"}
      </Button>
    </DashCard>
  );
}

export default function DashboardVerificationPage() {
  return (
    <div className="flex flex-col gap-4.5">
      <div>
        <h1 className="text-[clamp(1.45rem,2.4vw,1.85rem)] leading-[1.15] font-semibold tracking-[-0.03em] text-white">
          Verification
        </h1>
        <p className="mt-1.5 text-[0.925rem] leading-snug text-white/80">
          Upload your organisation&apos;s compliance documents for admin review.
          PDF, JPG or PNG, up to 5 MB each.
        </p>
      </div>

      <h2 className="text-[1.1rem] font-semibold text-white">
        Meridian Capital Ltd — Required Documents
      </h2>

      {VERIFICATION_DOCS.map((doc) => (
        <VerificationUploadCard key={doc.key} doc={doc} />
      ))}
    </div>
  );
}
