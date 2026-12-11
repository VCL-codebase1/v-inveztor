type Brand = "idf" | "lpo" | "quirent" | "quicksal";

const labels: Record<Brand, string> = {
  idf: "I/DF",
  lpo: "L/PO",
  quirent: "Qui-RENT",
  quicksal: "QuickSal",
};

export function ProductMark({ brand }: { brand: Brand }) {
  return (
    <span className="product-mark">
      <BrandIcon brand={brand} />
      <span>
        {brand === "lpo" ? (
          <>
            <span style={{ color: "#7eb6ff" }}>L/</span>
            <span style={{ color: "#e2b82e" }}>PO</span>
          </>
        ) : brand === "idf" ? (
          <>
            <span style={{ color: "#8fd0ff" }}>I/</span>
            <span style={{ color: "#4db69d" }}>DF</span>
          </>
        ) : (
          <span style={{ color: "#d7e7f5" }}>{labels[brand]}</span>
        )}
      </span>
    </span>
  );
}

function BrandIcon({ brand }: { brand: Brand }) {
  if (brand === "lpo") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M4 8.5 12 4l8 4.5-8 4.5L4 8.5Z" fill="#3d6fd8" />
        <path d="M4 12.2 12 16.6l8-4.4" fill="none" stroke="#6ea0f0" strokeWidth="1.6" />
        <path d="M4 15.6 12 20l8-4.4" fill="none" stroke="#8fb6f5" strokeWidth="1.6" />
      </svg>
    );
  }

  if (brand === "quirent") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M4 11.2 12 4.8l8 6.4" fill="none" stroke="#6ea0f0" strokeWidth="1.7" />
        <path d="M7 10.8V19h10v-8.2" fill="none" stroke="#d7e7f5" strokeWidth="1.6" />
      </svg>
    );
  }

  if (brand === "idf") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <rect x="4" y="5" width="16" height="14" rx="2" fill="#2d5fbf" />
        <path d="M8 9h8M8 12h6M8 15h7" stroke="#d7ecff" strokeWidth="1.4" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="8" fill="#2f64d6" />
      <path d="M12 7.5a4.5 4.5 0 1 1-3.2 7.7" fill="none" stroke="#e8f2ff" strokeWidth="1.7" />
    </svg>
  );
}
