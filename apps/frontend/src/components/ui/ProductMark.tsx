import Image from "next/image";
import { cn } from "@/lib/cn";

export type Brand =
  | "idf"
  | "lpo"
  | "quirent"
  | "quicksal"
  | "wocap"
  | "schain"
  | "invento"
  | "equip"
  | "quiod"
  | "renew"
  | "vinsure"
  | "vfunds"
  | "verichek";

const marks: Record<
  Brand,
  { src: string; alt: string; width: number; height: number; className?: string }
> = {
  idf: {
    src: "/images/products/idf-logo.png",
    alt: "I/DF",
    width: 80,
    height: 24,
  },
  lpo: { src: "/images/products/lpo.png", alt: "L/PO", width: 72, height: 20 },
  quirent: {
    src: "/images/products/quirent.png",
    alt: "Qui-RENT",
    width: 86,
    height: 24,
  },
  quicksal: {
    src: "/images/products/quicksal.png",
    alt: "QuickSal",
    width: 84,
    height: 30,
  },
  wocap: {
    src: "/images/products/wo-cap.png",
    alt: "WavyCAP",
    width: 90,
    height: 34,
  },
  schain: {
    src: "/images/products/schain.png",
    alt: "S/C",
    width: 88,
    height: 39,
  },
  invento: {
    src: "/images/products/invento.png",
    alt: "InvENTO",
    width: 88,
    height: 40,
  },
  equip: {
    src: "/images/products/equip.png",
    alt: "EQUIP",
    width: 88,
    height: 40,
  },
  quiod: {
    src: "/images/products/qui-od.png",
    alt: "Qui-OD",
    width: 88,
    height: 40,
  },
  renew: {
    src: "/images/products/renew-energ.png",
    alt: "RenewEnerg",
    width: 86,
    height: 28,
  },
  vinsure: {
    src: "/images/products/v-insure.png",
    alt: "V-INSURE",
    width: 76,
    height: 22,
  },
  vfunds: {
    src: "/images/products/v-funds.png",
    alt: "V-FUNDS",
    width: 84,
    height: 26,
  },
  verichek: {
    src: "/images/products/veri-chek.png",
    alt: "VERI-CHEK",
    width: 104,
    height: 34,
  },
};

export function ProductMark({
  brand,
  className,
}: {
  brand: Brand;
  className?: string;
}) {
  const mark = marks[brand];

  return (
    <span className={cn("inline-flex min-h-6 items-center", className)}>
      <Image
        src={mark.src}
        alt={mark.alt}
        width={mark.width}
        height={mark.height}
        className="h-6 w-auto max-w-[6.5rem] object-contain object-left"
      />
    </span>
  );
}
