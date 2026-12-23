"use client";

import React from "react";

interface GoodsServicesSectionProps {
  goodsDescription: string;
  onGoodsDescriptionChange: (val: string) => void;
  deliveryDate: string;
  onDeliveryDateChange: (val: string) => void;
}

export function GoodsServicesSection({
  goodsDescription,
  onGoodsDescriptionChange,
  deliveryDate,
  onDeliveryDateChange,
}: GoodsServicesSectionProps) {
  const gradientBoxClass = `
    p-[1.2px] rounded-xl
    bg-[#CBD5E5] focus-within:bg-[#0D2242]
    focus-within:shadow-[0_10px_25px_-3px_rgba(13,34,66,0.30),0_4px_12px_rgba(13,34,66,0.16)]
    transition-all
  `;

  return (
    <div className="space-y-3 pt-1">
      <h4 className="text-xs font-bold text-[#0D2242] dark:text-[#4DB69D]">
        Goods or services
      </h4>

      <div>
        <label className="block text-xs font-bold text-[#0B1526] dark:text-slate-200 mb-1">
          Description of goods or services
        </label>
        <div className={gradientBoxClass}>
          <textarea
            rows={3}
            placeholder="Supply of industrial goods, logistics, or commercial trade merchandise..."
            value={goodsDescription}
            onChange={(e) => onGoodsDescriptionChange(e.target.value)}
            className="w-full p-3 rounded-[10.8px] bg-[#F1F2F4] dark:bg-slate-800/90
              text-xs font-medium text-[#0B1526] dark:text-slate-100
              placeholder:text-[#94A3B8] focus:outline-none"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-bold text-[#0B1526] dark:text-slate-200 mb-1">
          Delivery date
        </label>
        <div className={gradientBoxClass}>
          <input
            type="date"
            value={deliveryDate}
            onChange={(e) => onDeliveryDateChange(e.target.value)}
            className="w-full h-10 px-3.5 rounded-[10.8px] bg-[#F1F2F4] dark:bg-slate-800/90
              text-xs font-semibold text-[#0B1526] dark:text-slate-100
              placeholder:text-[#94A3B8] focus:outline-none"
          />
        </div>
      </div>
    </div>
  );
}
