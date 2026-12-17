"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/Button";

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

const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5 MB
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

      // TODO: Wire to your backend upload endpoint when ready:
      // const res = await fetch("/api/v1/verification/documents", {
      //   method: "POST",
      //   body: formData,
      // });
      // if (!res.ok) throw new Error("Upload failed");

      await new Promise((resolve) => setTimeout(resolve, 400));
      setSubmitted(true);
    } catch {
      setError("Unable to upload document right now. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="dash-card dash-card--beam">
      <div className="dash-card__inner">
        <div className="dash-banner" style={{ marginBottom: 0 }}>
          <div>
            <h2>{doc.title}</h2>
            <p>{doc.subtitle}</p>
          </div>
          <span
            className={
              submitted
                ? "dash-pill dash-pill--verified"
                : "dash-pill dash-pill--muted"
            }
          >
            {submitted ? "Pending admin review" : "Not submitted"}
          </span>
        </div>

        <div className="dash-file-bar">
          <input
            ref={inputRef}
            type="file"
            accept=".pdf,.jpg,.jpeg,.png"
            hidden
            onChange={(e) => handleFileChange(e.target.files?.[0])}
          />
          <button
            type="button"
            className="dash-file-btn"
            onClick={() => inputRef.current?.click()}
            disabled={submitting}
          >
            Choose File
          </button>
          <span className="dash-file-name">
            {selectedFile ? selectedFile.name : "no file selected"}
          </span>
        </div>

        {error ? (
          <p className="vi-error" style={{ marginBottom: "0.75rem" }}>
            {error}
          </p>
        ) : null}

        <Button
          type="button"
          size="md"
          rounded="md"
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
      </div>
    </div>
  );
}

export default function DashboardVerificationPage() {
  return (
    <div className="dash-stack">
      <div className="dash__header" style={{ marginBottom: 0 }}>
        <h1 className="dash__title">Verification</h1>
        <p className="dash__subtitle">
          Upload your organisation's compliance documents for admin review.
          PDF, JPG or PNG, up to 5 MB each.
        </p>
      </div>

      <h2 className="dash-section-title" style={{ fontSize: "1.1rem" }}>
        Meridian Capital Ltd — Required Documents
      </h2>

      {VERIFICATION_DOCS.map((doc) => (
        <VerificationUploadCard key={doc.key} doc={doc} />
      ))}
    </div>
  );
}