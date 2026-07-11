import { heroines } from "../data/gameData";
import { accentStyle, archetypeLabels, heroinePortraitSrc } from "../ui/viewHelpers";
import "./heroine-card.css";

export interface HeroineCardProps {
  heroine: (typeof heroines)[number];
  owned: boolean;
  copies?: number;
  footer: string;
  action?: {
    label: string;
    disabled: boolean;
    onClick: () => void;
  };
}

export function HeroineCard({ heroine, owned, copies, footer, action }: HeroineCardProps) {
  return (
    <article className={`heroine-card ${heroine.rarity} ${owned ? "" : "locked"}`} style={accentStyle(heroine.accent)}>
      <div className="portrait-frame">
        <div className="portrait-glow" />
        <img className="heroine-portrait" src={heroinePortraitSrc(heroine.id)} alt="" loading="lazy" />
        <span className="portrait-constellation" aria-hidden />
        <span className="portrait-shine" aria-hidden />
      </div>
      <div className="heroine-meta">
        <span className={`card-rarity ${heroine.rarity}`}>{heroine.rarity}</span>
        <h3>{heroine.name}</h3>
        <strong>{heroine.title}</strong>
        <p>{heroine.role} / {archetypeLabels[heroine.archetype]}</p>
      </div>
      <footer>
        <span>{footer}</span>
        {copies ? <span>x{copies}</span> : null}
      </footer>
      {action ? (
        <button
          className={action.disabled ? "disabled-action hero-action" : "secondary-action hero-action"}
          disabled={action.disabled}
          onClick={action.onClick}
          type="button"
        >
          {action.label}
        </button>
      ) : null}
    </article>
  );
}
