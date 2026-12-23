'use client';

import React from 'react';

interface InvoiceIconProps {
  className?: string;
  width?: number;
  height?: number;
  stroke?: string;
  strokeWidth?: number;
}

export function InvoiceIcon({
  className = '',
  width = 40,
  height = 40,
  stroke = '#0D2242',
  strokeWidth = 2,
}: InvoiceIconProps) {
  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M11.6667 5H23.3334L31.6667 13.3333V35H11.6667V5Z"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        stroke={stroke}
      />
      <path
        d="M23.3333 5V13.3333H31.6667M15 21.6667H25M15 28.3333H25"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        stroke={stroke}
      />
    </svg>
  );
}

export default InvoiceIcon;
