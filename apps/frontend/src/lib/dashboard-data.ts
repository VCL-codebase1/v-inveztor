export type DashboardProduct = {
    id: string;
    name: string;
    logo: string;
    description: string;
    available: boolean;
    href?: string;
  };
  
  export const DASHBOARD_PRODUCTS: DashboardProduct[] = [
    {
      id: "idf",
      name: "IDF",
      logo: "/images/products/idf.png",
      description:
        "Get cash against unpaid invoices from approved principals, or fund them.",
      available: true,
      href: "/dashboard/idf",
    },
    {
      id: "lpo",
      name: "L/PO",
      logo: "/images/products/lpo.png",
      description: "Finance purchase orders before delivery, or fund them.",
      available: false,
    },
    {
      id: "quirent",
      name: "QuickRent",
      logo: "/images/products/quirent.png",
      description: "Pay your rent upfront and repay in instalments, or fund rent.",
      available: false,
    },
    {
      id: "quicksal",
      name: "QuickSal",
      logo: "/images/products/quicksal.png",
      description: "Get an advance on your salary, or fund salary advances.",
      available: false,
    },
    {
      id: "veri-chek",
      name: "Veri-Chek",
      logo: "/images/products/veri-chek.png",
      description: "Verify borrower creditworthiness and financial history in seconds.",
      available: false,
    },
    {
      id: "schain",
      name: "Supply Chain Financing",
      logo: "/images/products/schain.png",
      description: "Unlock working capital across your supplier and distributor network.",
      available: false,
    },
    {
      id: "equip",
      name: "Equipment Financing",
      logo: "/images/products/equip.png",
      description: "Acquire business-critical machinery and assets with flexible terms.",
      available: false,
    },
    {
      id: "invento",
      name: "Quick Inventory Advance",
      logo: "/images/products/invento.png",
      description: "Restock fast-moving inventory ahead of peak demand cycles.",
      available: false,
    },
    {
      id: "qui-od",
      name: "Quick Overdraft Advance",
      logo: "/images/products/qui-od.png",
      description: "On-demand revolving liquidity buffer for day-to-day cashflow gaps.",
      available: false,
    },
    {
      id: "v-funds",
      name: "Venture Funds Matchmaking",
      logo: "/images/products/v-funds.png",
      description: "Connect growth-stage businesses with institutional venture capital.",
      available: false,
    },
    {
      id: "wo-cap",
      name: "Working Capital",
      logo: "/images/products/wo-cap.png",
      description: "Short-term operational funding tailored to your revenue cycle.",
      available: false,
    },
    {
      id: "v-insure",
      name: "Quick Insurance",
      logo: "/images/products/v-insure.png",
      description: "Protect credit facilities, goods in transit, and business assets.",
      available: false,
    },
    {
      id: "renew-energ",
      name: "Renewable Energy Finance",
      logo: "/images/products/renew-energ.png",
      description: "Fund solar and clean-energy installations with structured repayments.",
      available: false,
    },
  ];