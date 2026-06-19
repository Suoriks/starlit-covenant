import { ScrollText, Shield, SlidersHorizontal, Sparkles, Volume2, Zap, type LucideIcon } from "lucide-react";
import type { AppLanguage, UserSettings } from "../game/types";

const settingsCopy: Record<
  AppLanguage,
  {
    eyebrow: string;
    title: string;
    intro: string;
    reducedMotion: string;
    reducedMotionDescription: string;
    highContrast: string;
    highContrastDescription: string;
    effectIntensity: string;
    music: string;
    sfx: string;
    textSpeed: string;
  }
> = {
  ru: {
    eyebrow: "Комфорт",
    title: "Настройки клиента",
    intro: "Эти параметры сохраняются локально и применяются сразу к интерфейсу прототипа.",
    reducedMotion: "Сниженное движение",
    reducedMotionDescription: "Убирает hover-сдвиги и анимационные переходы.",
    highContrast: "Высокий контраст",
    highContrastDescription: "Усиливает панели, границы и читаемость текста.",
    effectIntensity: "Интенсивность эффектов",
    music: "Музыка",
    sfx: "SFX",
    textSpeed: "Скорость текста"
  },
  en: {
    eyebrow: "Comfort",
    title: "Client Settings",
    intro: "These options are saved locally and apply to the prototype interface immediately.",
    reducedMotion: "Reduced motion",
    reducedMotionDescription: "Removes hover shifts and animated transitions.",
    highContrast: "High contrast",
    highContrastDescription: "Strengthens panels, borders, and text readability.",
    effectIntensity: "Effect intensity",
    music: "Music",
    sfx: "SFX",
    textSpeed: "Text speed"
  }
};

export function SettingsView({
  settings,
  onChange
}: {
  settings: UserSettings;
  onChange: (settings: UserSettings) => void;
}) {
  function patchSettings(patch: Partial<UserSettings>) {
    onChange({
      ...settings,
      ...patch
    });
  }

  const copy = settingsCopy[settings.language];

  return (
    <section className="settings-layout">
      <div className="lore-panel">
        <p className="eyebrow">{copy.eyebrow}</p>
        <h2>{copy.title}</h2>
        <p>{copy.intro}</p>
      </div>
      <div className="settings-grid">
        <SettingToggle
          icon={SlidersHorizontal}
          label={copy.reducedMotion}
          description={copy.reducedMotionDescription}
          checked={settings.reducedMotion}
          onChange={(checked) => patchSettings({ reducedMotion: checked })}
        />
        <SettingToggle
          icon={Shield}
          label={copy.highContrast}
          description={copy.highContrastDescription}
          checked={settings.highContrast}
          onChange={(checked) => patchSettings({ highContrast: checked })}
        />
        <SettingSlider
          icon={Sparkles}
          label={copy.effectIntensity}
          value={settings.effectIntensity}
          onChange={(value) => patchSettings({ effectIntensity: value })}
        />
        <SettingSlider
          icon={Volume2}
          label={copy.music}
          value={settings.musicVolume}
          onChange={(value) => patchSettings({ musicVolume: value })}
        />
        <SettingSlider
          icon={Zap}
          label={copy.sfx}
          value={settings.sfxVolume}
          onChange={(value) => patchSettings({ sfxVolume: value })}
        />
        <SettingSlider
          icon={ScrollText}
          label={copy.textSpeed}
          value={settings.textSpeed}
          onChange={(value) => patchSettings({ textSpeed: value })}
        />
      </div>
    </section>
  );
}

function SettingToggle({
  icon: Icon,
  label,
  description,
  checked,
  onChange
}: {
  icon: LucideIcon;
  label: string;
  description: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="setting-card toggle-card">
      <Icon size={20} aria-hidden />
      <span>
        <strong>{label}</strong>
        <small>{description}</small>
      </span>
      <input type="checkbox" checked={checked} onChange={(event) => onChange(event.currentTarget.checked)} />
    </label>
  );
}

function SettingSlider({
  icon: Icon,
  label,
  value,
  onChange
}: {
  icon: LucideIcon;
  label: string;
  value: number;
  onChange: (value: number) => void;
}) {
  return (
    <label className="setting-card slider-card">
      <span className="setting-heading">
        <Icon size={20} aria-hidden />
        <strong>{label}</strong>
        <em>{value}%</em>
      </span>
      <input
        type="range"
        min="0"
        max="100"
        step="5"
        value={value}
        onChange={(event) => onChange(Number(event.currentTarget.value))}
      />
    </label>
  );
}
