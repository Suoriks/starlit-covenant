export interface MeterProps {
  value: number;
  max: number;
  tone: "ally" | "danger";
}

export function Meter({ value, max, tone }: MeterProps) {
  const width = `${Math.max(0, Math.min(100, (value / max) * 100))}%`;
  return (
    <div className={`meter ${tone}`}>
      <span style={{ width }} />
    </div>
  );
}
