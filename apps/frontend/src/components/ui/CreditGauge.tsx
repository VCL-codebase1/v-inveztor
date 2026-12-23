import { Button } from "@/components/ui/Button";

export function CreditGauge({ value = 550 }: { value?: number }) {
  const min = 0;
  const max = 1000;
  const ratio = Math.min(1, Math.max(0, (value - min) / (max - min)));
  const angle = -180 + ratio * 180;
  const radians = (angle * Math.PI) / 180;
  const cx = 160;
  const cy = 150;
  const needle = 78;
  const nx = cx + Math.cos(radians) * needle;
  const ny = cy + Math.sin(radians) * needle;

  return (
    <div className="relative z-2 flex w-full flex-col items-center">
      <svg
        viewBox="0 0 320 190"
        role="img"
        aria-label={`Illustrative credit score ${value}`}
        className="h-auto w-[min(100%,29rem)]"
      >
        <defs>
          <linearGradient id="gaugeArc" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#f0a07a" />
            <stop offset="38%" stopColor="#f0c14d" />
            <stop offset="68%" stopColor="#c6d84a" />
            <stop offset="100%" stopColor="#3dcc6e" />
          </linearGradient>
        </defs>
        <path
          d="M42 150 A118 118 0 0 1 278 150"
          fill="none"
          stroke="url(#gaugeArc)"
          strokeWidth="28"
          strokeLinecap="round"
        />
        {[
          [52, 128, "200"],
          [92, 62, "400"],
          [160, 28, "600"],
          [228, 62, "800"],
          [268, 128, "1000"],
        ].map(([x, y, label]) => (
          <text
            key={String(label)}
            x={x}
            y={y}
            fill="#d5e0ea"
            fontSize="11"
            textAnchor="middle"
          >
            {label}
          </text>
        ))}
        <line
          x1={cx}
          y1={cy}
          x2={nx}
          y2={ny}
          stroke="#f08a62"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <circle cx={cx} cy={cy} r="6" fill="#f08a62" />
      </svg>
      <div className="absolute top-[47%] text-[clamp(2.35rem,4vw,3.25rem)] font-medium tracking-[-0.04em] text-white">
        {value}
      </div>
      <Button href="/creditcheck" size="sm" className="mt-2">
        Check your credit score
      </Button>
    </div>
  );
}
