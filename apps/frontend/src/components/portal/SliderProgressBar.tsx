"use client";

import React from "react";
import Image from "next/image";

/**
 * Transparent high-resolution document/slider graphic icon data URI.
 */
export const USER_SLIDER_ICON_DATA =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABIAAAASCAYAAABWzo5XAAAAvklEQVR4AezT2wnCMBQG4P8En8VN7Ajtu3QDlU5inaTUDSziqxmhIzhCFzDx0NIbyaERfBE85O8F0q+ckCh8qVxoV8RIy9ybuNhI/3UhpWKATt6sVw8ImIJU1YHQx7ySbpqNIGAy1H05v1pbAn7sM4jUluVmwPilH2GQQQMiDWrvNUNPToRJhUH3rMZ1nwwBuMWJwo9hEE9cGn9oaYWAX1qj9GIhpT3U83bd1ozRvGvPYRkxF7plGtUxD8ro4A0AAP//H2+pRgAAAAZJREFUAwCV32AllNC3FQAAAABJRU5ErkJggg==";

export interface SliderProgressBarProps {
  /**
   * Current active step (1-indexed, e.g. 1 to totalSteps).
   */
  currentStep?: number;
  /**
   * Total number of steps in the flow (e.g. 3, 9, etc.). Defaults to 3.
   */
  totalSteps?: number;
  /**
   * Direct percentage override (0 to 100).
   * If provided, overrides currentStep / totalSteps calculation.
   */
  percent?: number;
  /**
   * Custom class name applied to the outer wrapper.
   */
  className?: string;
  /**
   * Custom icon src URL or data URI. Defaults to USER_SLIDER_ICON_DATA.
   */
  iconSrc?: string;
  /**
   * Whether to show the icon marker on the slider. Defaults to true.
   */
  showIcon?: boolean;
}

/**
 * Reusable animated Slider Progress Bar with custom document icon thumb.
 * Supports any number of steps (e.g. 3, 9, 12) or direct percent values.
 */
export function SliderProgressBar({
  currentStep = 1,
  totalSteps = 3,
  percent,
  className = "",
  iconSrc = USER_SLIDER_ICON_DATA,
  showIcon = true,
}: SliderProgressBarProps) {
  // Compute progress percentage
  const progressPercent = Math.min(
    100,
    Math.max(
      0,
      percent !== undefined
        ? percent
        : Math.round((currentStep / Math.max(1, totalSteps)) * 100)
    )
  );

  return (
    <div className={`relative w-full mb-2 pt-3 pb-2 ${className}`}>
      <div className="w-full h-1 relative">
        {/* Progress Bar Track & Active filled line (background layer) */}
        <div className="w-full h-full bg-[#E3EAF6] dark:bg-slate-750 rounded-full relative z-0">
          <div
            className="h-full bg-[linear-gradient(90deg,#0151A5_0%,#04A8F6_100%)] rounded-full transition-all duration-300 ease-out"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        {/* Slider Icon Marker (foreground layer) */}
        {showIcon && (
          <div
            className="absolute top-1.5 -translate-y-1/2 w-4.5 h-4.5 transition-all duration-300 ease-out flex items-center justify-center pointer-events-none z-20"
            style={{
              left: `${progressPercent}%`,
              transform:
                progressPercent <= 2
                  ? "translate(0%, -50%)"
                  : progressPercent >= 95
                  ? "translate(-100%, -50%)"
                  : "translate(-50%, -50%)",
            }}
          >
            <Image
              src={iconSrc}
              alt="slider progress icon"
              width={18}
              height={18}
              className="object-contain drop-shadow -rotate-12"
              unoptimized
            />
          </div>
        )}
      </div>
    </div>
  );
}

export default SliderProgressBar;
