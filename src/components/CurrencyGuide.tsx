import { currencyGuide } from "../data/onboarding";

export function CurrencyGuide() {
  return (
    <div className="currency-guide" aria-label="Объяснение валют">
      {currencyGuide.map((item) => (
        <span key={item.label}>
          <strong>{item.label}</strong>
          {item.use}
        </span>
      ))}
    </div>
  );
}
