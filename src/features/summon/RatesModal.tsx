import { History, X } from "lucide-react";
import { heroines } from "../../data/gameData";
import { getDisplayedRates } from "../../game/gacha";
import type { AccountState, Rarity } from "../../game/types";
import { useDialogFocus } from "../../hooks/useDialogFocus";
import "./summon.css";

export interface RatesModalProps {
  account: AccountState;
  onClose: () => void;
}

export default function RatesModal({ account, onClose }: RatesModalProps) {
  const dialogRef = useDialogFocus<HTMLElement>(onClose);
  const rates = getDisplayedRates(account.pity);
  const grouped = {
    UR: heroines.filter((heroine) => heroine.rarity === "UR"),
    SSR: heroines.filter((heroine) => heroine.rarity === "SSR"),
    SR: heroines.filter((heroine) => heroine.rarity === "SR"),
    R: heroines.filter((heroine) => heroine.rarity === "R")
  };
  return (
    <div className="modal-backdrop" role="presentation">
      <section
        ref={dialogRef}
        className="rates-modal"
        role="dialog"
        aria-modal="true"
        aria-label="Шансы призыва"
        data-summon-rates-modal="true"
        data-pity={account.pity}
        data-history-count={account.pullHistory.length}
        tabIndex={-1}
      >
        <header>
          <div>
            <p className="eyebrow">Стандартный контракт</p>
            <h2>Шансы, гарантии и история</h2>
          </div>
          <button className="icon-button" aria-label="Закрыть" onClick={onClose} title="Закрыть" type="button">
            <X size={20} aria-hidden />
          </button>
        </header>
        <div className="rates-modal-grid">
          <div className="rates-section">
            <h3>Текущие шансы</h3>
            <div className="rate-grid modal-rate-grid">
              {(Object.keys(rates) as Rarity[]).map((rarity) => (
                <div key={rarity} className={`rate-card ${rarity}`}>
                  <span>{rarity}</span>
                  <strong>{Math.round(rates[rarity] * 1000) / 10}%</strong>
                </div>
              ))}
            </div>
            <p className="fine-print">
              Гарант {account.pity}/90. Мягкий гарант начинается после 50 призывов без UR. SR или выше гарантируется не реже 1 раза за 10 призывов.
            </p>
          </div>
          <div className="rates-section">
            <h3>Правила</h3>
            <ul className="rules-list">
              <li>Покупки в прототипе отключены; используются тестовые билеты и кристаллы.</li>
              <li>UR-гарант на 90-м призыве. После UR счетчик сбрасывается.</li>
              <li>Дубликаты конвертируются в сигилы памяти и не открывают эксклюзивные механики.</li>
              <li>Основная PvE-кампания проектируется как проходимая без платных покупок.</li>
            </ul>
          </div>
          <div className="rates-section pool-section">
            <h3>Пул баннера</h3>
            {(Object.keys(grouped) as Rarity[]).map((rarity) => (
              <div key={rarity} className="pool-row">
                <span className={`card-rarity ${rarity}`}>{rarity}</span>
                <p>{grouped[rarity].map((heroine) => heroine.name).join(", ")}</p>
              </div>
            ))}
          </div>
          <div className="rates-section">
            <h3>
              <History size={18} aria-hidden />
              История
            </h3>
            <div className="history-list">
              {account.pullHistory.length === 0 ? (
                <span className="fine-print">История появится после первого призыва.</span>
              ) : (
                account.pullHistory.slice(0, 10).map((pull, index) => {
                  const heroine = heroines.find((entry) => entry.id === pull.heroineId);
                  return (
                    <div key={`${pull.heroineId}-${pull.pityBefore}-${index}`} className="history-row">
                      <span className={`card-rarity ${pull.rarity}`}>{pull.rarity}</span>
                      <strong>{heroine?.name ?? pull.heroineId}</strong>
                      <small>{pull.isDuplicate ? `Дубликат +${pull.memorySigils}` : "Новый контракт"}</small>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
