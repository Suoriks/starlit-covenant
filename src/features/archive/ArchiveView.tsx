import { ScrollText } from "lucide-react";
import { storyChapters } from "../../data/gameData";
import { assetPath } from "../../ui/assets";
import { heroinePortraitSrc } from "../../ui/viewHelpers";
import "./archive.css";

export default function ArchiveView() {
  return (
    <section className="archive-layout">
      <MemoryRewriteConsequence />
      <div className="lore-panel">
        <p className="eyebrow">Сюжет</p>
        <h2>Ночной Архив уже видел победу</h2>
        <p>
          Астрея держится на контрактах созвездий. Падение Полярной Башни раскололо небо, а Пустая
          Звезда показывает Куратору будущие поражения, которых еще не случилось.
        </p>
      </div>
      <div className="chapter-list">
        {storyChapters.map((chapter) => (
          <article key={chapter.id} className="chapter-card">
            <ScrollText size={18} aria-hidden />
            <div>
              <span>{chapter.district}</span>
              <h3>{chapter.title}</h3>
              <p>{chapter.text}</p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

function MemoryRewriteConsequence() {
  return (
    <article className="memory-consequence">
      <div className="memory-cast">
        <img src={heroinePortraitSrc("iris")} alt="" loading="lazy" />
        <div className="erased-ally">
          <img src={heroinePortraitSrc("yuna")} alt="" loading="lazy" />
          <span>имя стерто</span>
        </div>
        <img src={assetPath("assets/enemies/void_queen.png")} alt="" loading="lazy" />
      </div>
      <div className="memory-copy">
        <p className="eyebrow">Перезапись памяти / последствие</p>
        <h2>Юна исчезла из записи</h2>
        <div className="rewrite-lines">
          <span className="erased">Победа: город спасен, Юна не существовала.</span>
          <span className="restored">Ирис ломает запись: "Верните ее имя, даже если башня проснется."</span>
        </div>
        <p>Выбор в сердце башни меняет маршрут, награду и правило финального босса.</p>
        <div className="consequence-rewards">
          <span>Юна восстановлена</span>
          <span>Новый узел: Обсерватория имен</span>
          <span>Награда: SSR-карта выбора</span>
          <span>Правило босса: таймер перезаписи +1</span>
        </div>
      </div>
    </article>
  );
}
