import { Button } from '@/components/ui/Button';

export function CreditGauge({ value = 550 }: { value?: number }) {
  const min = 0;
  const max = 1000;
  const ratio = Math.min(1, Math.max(0, (value - min) / (max - min)));
  const angle = -180 + ratio * 180;
  const radians = (angle * Math.PI) / 180;
  const cx = 180;
  const cy = 165;
  const needle = 78;
  const nx = cx + Math.cos(radians) * needle;
  const ny = cy + Math.sin(radians) * needle;

  return (
    <div className="relative z-2 flex w-full flex-col items-center">
      <svg
        viewBox="0 0 360 205"
        role="img"
        aria-label={`Illustrative credit score ${value}`}
        className="h-auto w-[min(100%,31rem)]"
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
          d="M62 165 A118 118 0 0 1 298 165"
          fill="none"
          stroke="url(#gaugeArc)"
          strokeWidth="28"
          strokeLinecap="round"
        />
        {[
          [26, 169, '200'],
          [78, 62, '400'],
          [180, 22, '600'],
          [282, 62, '800'],
          [334, 169, '1000'],
        ].map(([x, y, label]) => (
          <text key={String(label)} x={x} y={y} fill="#acbdc8" fontSize="12" textAnchor="middle">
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
      <div className="absolute top-[48%] text-[clamp(2.35rem,4vw,3.25rem)] font-medium tracking-[-0.04em] text-white">
        {value}
      </div>
      <Button href="/creditcheck" size="sm" className="mt-2">
        Check your credit score
      </Button>
    </div>
  );
}
