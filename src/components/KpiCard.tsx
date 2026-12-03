import type { ReactNode } from 'react';

export type KpiAccent =
  | 'blue'
  | 'lightblue'
  | 'green'
  | 'yellow'
  | 'red'
  | 'purple'
  | 'teal'
  | 'orange';

const ACCENT_STYLES: Record<
  KpiAccent,
  { borderTop: string; iconBg: string; iconText: string; valueTint: string }
> = {
  blue: {
    borderTop: 'border-t-[#2563EB]',
    iconBg: 'bg-[#EFF6FF]',
    iconText: 'text-[#2563EB]',
    valueTint: 'text-[#0F2942]',
  },
  lightblue: {
    borderTop: 'border-t-[#0EA5E9]',
    iconBg: 'bg-[#E0F2FE]',
    iconText: 'text-[#0284C7]',
    valueTint: 'text-[#0C4A6E]',
  },
  green: {
    borderTop: 'border-t-[#16A34A]',
    iconBg: 'bg-[#DCFCE7]',
    iconText: 'text-[#16A34A]',
    valueTint: 'text-[#14532D]',
  },
  yellow: {
    borderTop: 'border-t-[#EAB308]',
    iconBg: 'bg-[#FEF9C3]',
    iconText: 'text-[#CA8A04]',
    valueTint: 'text-[#713F12]',
  },
  red: {
    borderTop: 'border-t-[#EF4444]',
    iconBg: 'bg-[#FEE2E2]',
    iconText: 'text-[#DC2626]',
    valueTint: 'text-[#7F1D1D]',
  },
  purple: {
    borderTop: 'border-t-[#7C3AED]',
    iconBg: 'bg-[#F3E8FF]',
    iconText: 'text-[#7C3AED]',
    valueTint: 'text-[#4C1D95]',
  },
  teal: {
    borderTop: 'border-t-[#0D9488]',
    iconBg: 'bg-[#CCFBF1]',
    iconText: 'text-[#0D9488]',
    valueTint: 'text-[#134E4A]',
  },
  orange: {
    borderTop: 'border-t-[#F97316]',
    iconBg: 'bg-[#FFEDD5]',
    iconText: 'text-[#EA580C]',
    valueTint: 'text-[#7C2D12]',
  },
};

interface KpiCardProps {
  label: string;
  value: string;
  sublabel?: string;
  deltaText?: string;
  deltaPositive?: boolean | null;
  icon?: ReactNode;
  accent?: KpiAccent;
  testId?: string;
}

export function KpiCard({
  label,
  value,
  sublabel,
  deltaText,
  deltaPositive = null,
  icon,
  accent = 'blue',
  testId,
}: KpiCardProps) {
  const isLongValue = value.length > 18;
  const styles = ACCENT_STYLES[accent];

  return (
    <div
      data-testid={testId}
      className={`rounded-xl border border-blue-100 border-t-[3px] ${styles.borderTop} bg-white p-4 shadow-xs flex flex-col justify-between gap-2 min-w-0 overflow-hidden transition-shadow hover:shadow-sm`}
    >
      <div className="flex items-center justify-between gap-2 min-w-0">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 truncate">
          {label}
        </span>
        {icon && (
          <span
            className={`w-7 h-7 rounded-lg ${styles.iconBg} ${styles.iconText} flex items-center justify-center shrink-0`}
          >
            {icon}
          </span>
        )}
      </div>
      <div
        title={value}
        className={`font-bold ${styles.valueTint} tabular-nums leading-tight truncate ${
          isLongValue ? 'text-base' : 'text-2xl'
        }`}
      >
        {value}
      </div>
      {(sublabel || deltaText) && (
        <div className="flex items-center justify-between gap-2 text-xs">
          {sublabel && <span className="text-slate-500 truncate">{sublabel}</span>}
          {deltaText && (
            <span
              className={`font-semibold tabular-nums whitespace-nowrap shrink-0 ${
                deltaPositive === true
                  ? 'text-[#16A34A]'
                  : deltaPositive === false
                    ? 'text-[#DC2626]'
                    : 'text-[#2563EB]'
              }`}
            >
              {deltaText}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
