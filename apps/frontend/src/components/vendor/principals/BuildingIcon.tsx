"use client";

import React from "react";

export interface BuildingIconProps {
  className?: string;
}

export function BuildingIcon({ className = "w-7 h-7" }: BuildingIconProps) {
  return (
    <svg
      className={className}
      width="40"
      height="40"
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        d="M5 35H8.33333M8.33333 35H31.6667M8.33333 35V11.6667L20 5L31.6667 11.6667V35M31.6667 35H35M15 15H16.6667M15 21.6667H16.6667M23.3333 15H25M23.3333 21.6667H25"
        strokeWidth="3.29433"
        strokeLinecap="round"
        strokeLinejoin="round"
        stroke="#0D2242"
      />
    </svg>
  );
}

export default BuildingIcon;
