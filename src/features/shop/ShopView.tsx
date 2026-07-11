import { ShoppingBag, Sparkles } from "lucide-react";
import { shopProducts } from "../../data/gameData";
import type { AccountState, ShopProduct } from "../../game/types";
import { assetPath } from "../../ui/assets";
import { heroinePortraitSrc } from "../../ui/viewHelpers";
import "./shop.css";

export interface ShopViewProps {
  account: AccountState;
  onSpendLimitChange: (limit: number) => void;
  onPreviewPurchase: (product: ShopProduct) => void;
  onClearPreviewHistory: () => void;
}

export default function ShopView({
  account,
  onSpendLimitChange,
  onPreviewPurchase,
  onClearPreviewHistory
}: ShopViewProps) {
  const previewWindowStart = Date.now() - 30 * 24 * 60 * 60 * 1000;
  const activePreviewHistory = account.purchasePreviewHistory.filter((entry) => {
    const timestamp = Date.parse(entry.at);
    return Number.isFinite(timestamp) && timestamp >= previewWindowStart;
  });
  const previewTotal = activePreviewHistory.reduce((sum, entry) => sum + entry.priceUsd, 0);
  const featuredProduct = shopProducts[0];

  return (
    <section className="shop-layout">
      <div className="shop-overview">
        <div className="lore-panel support-hero">
          <div className="support-copy">
            <p className="eyebrow">Поддержка разработки</p>
            <h2>{featuredProduct.title}</h2>
            <p>{featuredProduct.description}</p>
            <div className="support-price-row">
              <strong>${featuredProduct.priceUsd.toFixed(2)}</strong>
              <button
                className={previewTotal + featuredProduct.priceUsd > account.spendLimitUsd ? "disabled-action" : "primary-action"}
                disabled={previewTotal + featuredProduct.priceUsd > account.spendLimitUsd}
                onClick={() => onPreviewPurchase(featuredProduct)}
                type="button"
              >
                <ShoppingBag size={18} aria-hidden />
                Поддержать
              </button>
            </div>
            <div className="fairness-strip">
              <span>Только косметика</span>
              <span>PvE без покупок</span>
              <span>Без боевой силы</span>
            </div>
            <div className="support-value-list">
              <span>Костюм Ирис Ночного Архива</span>
              <span>Анимированная рубашка Ночного Архива</span>
              <span>Артбук 40 страниц + 12 треков</span>
              <span>Рамка профиля основателя</span>
            </div>
          </div>
          <FounderPackPreview />
          <FounderPremiumSpread />
        </div>
        <SupportValueLedger product={featuredProduct} previewTotal={previewTotal} spendLimit={account.spendLimitUsd} />
        <div className="spend-guard">
          <div>
            <p className="eyebrow">Лимит трат</p>
            <h3>${previewTotal.toFixed(2)} / ${account.spendLimitUsd}</h3>
            <p>Лимит и история предпросмотров делают покупку добровольной и прозрачной до подключения реального checkout.</p>
          </div>
          <label>
            <span>Лимит preview-трат</span>
            <input
              type="range"
              min="0"
              max="100"
              step="5"
              value={account.spendLimitUsd}
              onChange={(event) => onSpendLimitChange(Number(event.currentTarget.value))}
            />
          </label>
        </div>
      </div>

      <div className="product-grid">
        {shopProducts.map((product) => {
          const overLimit = previewTotal + product.priceUsd > account.spendLimitUsd;
          return (
            <article key={product.id} className={`product-card ${product.charityEligible ? "charity-product" : ""}`}>
              <div>
                <span className="product-type">{product.type}</span>
                <h2>{product.title}</h2>
                <strong>${product.priceUsd.toFixed(2)}</strong>
                <p>{product.description}</p>
              </div>
              <ul>
                {product.contents.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
              {product.charityEligible ? (
                <div className="charity-note">
                  <Sparkles size={16} aria-hidden />
                  <span>Charity eligible после юридического approval условий кампании.</span>
                </div>
              ) : null}
              <button
                className={overLimit ? "disabled-action" : "secondary-action"}
                disabled={overLimit}
                onClick={() => onPreviewPurchase(product)}
                type="button"
              >
                <ShoppingBag size={18} aria-hidden />
                {overLimit ? "Лимит превышен" : "Поддержать"}
              </button>
              <small>{product.disabledReason}</small>
            </article>
          );
        })}
      </div>

      <div className="purchase-history-panel">
        <p className="eyebrow">История предпросмотров</p>
        <h2>История действий магазина</h2>
        <p>Лимит учитывает последние 30 дней. Это локальная симуляция — реальный checkout отключён.</p>
        {activePreviewHistory.length > 0 && (
          <button className="ghost-action" type="button" onClick={onClearPreviewHistory}>Очистить preview-сценарий</button>
        )}
        {activePreviewHistory.length === 0 ? (
          <p>История появится после нажатий предпросмотра. Реальные покупки в прототипе не выполняются.</p>
        ) : (
          <div className="purchase-history-list">
            {activePreviewHistory.map((entry, index) => (
              <div key={`${entry.productId}-${entry.at}-${index}`} className="purchase-row">
                <strong>{entry.title}</strong>
                <span>${entry.priceUsd.toFixed(2)}</span>
                <small>{new Date(entry.at).toLocaleString()}</small>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

function SupportValueLedger({
  product,
  previewTotal,
  spendLimit
}: {
  product: ShopProduct;
  previewTotal: number;
  spendLimit: number;
}) {
  const remaining = Math.max(0, spendLimit - previewTotal);
  return (
    <section className="support-value-ledger" aria-label="Доказательство ценности поддержки">
      <div>
        <p className="eyebrow">Прозрачность покупки</p>
        <h3>За что платит игрок</h3>
        <p>
          Набор продает внешний вид и медиа, а не победы. Сила отряда, кампания и операции остаются
          проходимыми без оплаты; магазин пока работает только как preview.
        </p>
      </div>
      <div className="support-ledger-grid">
        <span>
          Косметика <strong>{product.contents.filter((item) => /костюм|рубашка|рамка/i.test(item)).length} предмета</strong>
        </span>
        <span>
          Медиа <strong>артбук + OST</strong>
        </span>
        <span>
          Боевой бонус <strong>0 силы</strong>
        </span>
        <span>
          Лимит preview <strong>${remaining.toFixed(2)} осталось</strong>
        </span>
      </div>
      <div className="charity-ledger-row">
        <Sparkles size={18} aria-hidden />
        <span>
          10% charity-route планируется как отдельная проверяемая строка отчета после юридического approval и
          подключения реального checkout; в прототипе деньги не списываются.
        </span>
      </div>
    </section>
  );
}

function FounderPackPreview() {
  return (
    <div className="founder-preview" aria-label="Визуальный состав набора основателя">
      <div className="skin-compare" aria-label="Сравнение обычного и основательского скина">
        <div className="skin-card default">
          <img src={heroinePortraitSrc("iris")} alt="" loading="lazy" />
          <span>Базовый образ Ирис</span>
        </div>
        <div className="skin-card founder">
          <img src={assetPath("assets/generated/starlit-covenant-key-art-codex.png")} alt="" loading="lazy" />
          <span>Костюм Ночного Архива</span>
        </div>
      </div>
      <div className="pack-items-preview">
        <div className="card-back-preview">
          <img src={heroinePortraitSrc("iris")} alt="" loading="lazy" />
          <Sparkles size={24} aria-hidden />
          <div className="pack-item-copy">
            <strong>Анимированная рубашка</strong>
            <small>созвездия Ночного Архива</small>
          </div>
        </div>
        <div className="artbook-preview">
          <img src={assetPath("assets/generated/starlit-covenant-heroine-sheet-codex.png")} alt="" loading="lazy" />
          <div>
            <strong>40 страниц артбука</strong>
            <small>листы героинь</small>
            <small>концепты боссов</small>
            <small>набор обоев</small>
          </div>
        </div>
        <div className="ost-preview">
          <span className="ost-disc" />
          <div>
            <strong>12 треков саундтрека</strong>
            <small>Увертюра Архива</small>
            <small>Фаза Пустой Королевы</small>
            <small>Звездные титры</small>
          </div>
        </div>
        <div className="profile-frame-preview">
          <img src={heroinePortraitSrc("iris")} alt="" loading="lazy" />
          <div className="pack-item-copy">
            <strong>Рамка профиля основателя</strong>
            <small>золотой архивный контур</small>
          </div>
        </div>
      </div>
    </div>
  );
}

function FounderPremiumSpread() {
  return (
    <div className="founder-premium-spread" aria-label="Витрина косметики основателя">
      <div className="premium-copy">
        <p className="eyebrow">Опциональная поддержка</p>
        <h2>Косметика Ночного Архива</h2>
        <p>Регалия, рубашки карт, артбук и музыка. Сюжет, бой и прогресс остаются внутри игры.</p>
        <div className="premium-includes">
          <span>1 регалия Ирис</span>
          <span>3 рубашки карт</span>
          <span>40 стр. артбука</span>
          <span>12 треков OST</span>
        </div>
        <div className="premium-price-row">
          <span>опциональный DLC</span>
          <strong>косметика</strong>
          <small>без силы / сюжет и карты бесплатны</small>
        </div>
        <div className="premium-proof-strip">
          <span>вся механика бесплатна</span>
          <span>видно в сюжетных сценах</span>
          <span>видно на боевых картах</span>
        </div>
      </div>
      <div className="premium-split-view" aria-label="Крупное сравнение базового и поддерживающего образа">
        <div className="skin-split-panel base">
          <img src={heroinePortraitSrc("iris")} alt="" loading="lazy" />
          <div>
            <span>базовый образ</span>
            <strong>Ирис Нова</strong>
          </div>
        </div>
        <div className="skin-split-panel supporter">
          <img src={assetPath("assets/generated/starlit-covenant-key-art-codex.png")} alt="" loading="lazy" />
          <div>
            <span>регалия поддержки</span>
            <strong>Ночной Архив</strong>
          </div>
        </div>
      </div>
      <div className="premium-bundle-board">
        <div className="premium-combat-card-proof" aria-label="Рубашка карт в бою">
          <div className="supporter-card-back">
            <img src={assetPath("assets/generated/starlit-covenant-key-art-codex.png")} alt="" loading="lazy" />
            <span>Ночной Архив</span>
          </div>
          <div className="supporter-card-front">
            <span>SSR</span>
            <strong>Лунный Разрез</strong>
            <small>косметическая рубашка видна в руке</small>
            <b>2</b>
          </div>
        </div>
        <div className="premium-artbook-spread" aria-label="Превью артбука">
          <span>
            <img src={assetPath("assets/generated/starlit-covenant-heroine-sheet-codex.png")} alt="" loading="lazy" />
            <small>героини</small>
          </span>
          <span>
            <img src={assetPath("assets/generated/starlit-covenant-enemy-sheet-codex.png")} alt="" loading="lazy" />
            <small>боссы</small>
          </span>
          <span>
            <img src={assetPath("assets/generated/starlit-covenant-key-art-codex.png")} alt="" loading="lazy" />
            <small>обложка</small>
          </span>
          <strong>40 страниц артбука</strong>
        </div>
        <div className="premium-ost-tracklist" aria-label="Треклист OST">
          <span className="premium-disc" aria-hidden />
          <div>
            <strong>12 треков OST</strong>
            <small>01 Пустая Звезда</small>
            <small>07 Слом фазы</small>
            <small>12 Титры Астреи</small>
          </div>
        </div>
        <div className="premium-profile-compare" aria-label="Рамка профиля до и после">
          <span className="plain-profile">
            <img src={heroinePortraitSrc("iris")} alt="" loading="lazy" />
            <small>профиль</small>
          </span>
          <span className="founder-profile">
            <img src={heroinePortraitSrc("iris")} alt="" loading="lazy" />
            <small>рамка основателя</small>
          </span>
        </div>
      </div>
    </div>
  );
}
