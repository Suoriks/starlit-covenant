import { useRef, useState, type ChangeEvent } from "react";
import { Download, Upload, X } from "lucide-react";
import {
  clearRecoverySource,
  exportAccount,
  loadRecoverySource,
  type SaveAccountError,
  type SaveRecoveryMetadata
} from "../game/save";
import type { AccountState } from "../game/types";

export const MAX_SAVE_IMPORT_BYTES = 2 * 1024 * 1024;

export function SaveStatusBanner({
  recovery,
  saveError,
  writeBlocked,
  onStartFresh,
  onClose
}: {
  recovery: SaveRecoveryMetadata | null;
  saveError: SaveAccountError | null;
  writeBlocked: boolean;
  onStartFresh: () => void;
  onClose: () => void;
}) {
  const recoveredCount = recovery?.repairedFields.length ?? 0;
  const saveErrorText =
    saveError === "quota-exceeded"
      ? "В локальном хранилище закончилось место. Экспортируйте сохранение, прежде чем закрывать игру."
      : saveError
        ? "Браузер не разрешил записать локальное сохранение. Экспортируйте прогресс вручную."
        : null;
  const recoveryText = recovery
    ? recovery.status === "migrated"
      ? `Сохранение обновлено до схемы ${recovery.targetSchemaVersion}.`
      : recovery.reason === "unsupported-version"
        ? "Сейв создан более новой версией. Исходная запись сохранена отдельно; восстановленный профиль не удалит её."
        : recovery.reason === "invalid-json" || recovery.reason === "invalid-shape"
          ? "Повреждённый сейв восстановлен безопасно, а его исходная запись сохранена отдельно."
          : `Повреждённое сохранение безопасно восстановлено${recoveredCount > 0 ? `: исправлено полей — ${recoveredCount}` : ""}.`
    : null;

  const blockedText = writeBlocked
    ? "Автосохранение приостановлено: исходный сейв остаётся без изменений. Импортируйте совместимую копию или начните заново явно."
    : null;

  return (
    <aside className={`save-status-banner ${saveError || writeBlocked ? "error" : ""}`} role={saveError || writeBlocked ? "alert" : "status"}>
      <div>
        <strong>{writeBlocked ? "Защита сохранения" : saveError ? "Прогресс пока не записан" : "Сохранение проверено"}</strong>
        <span>{saveErrorText ?? recoveryText ?? blockedText}</span>
        {writeBlocked && (saveErrorText || recoveryText) && <span>{blockedText}</span>}
      </div>
      {writeBlocked ? (
        <button className="secondary-action" type="button" onClick={onStartFresh}>Начать заново</button>
      ) : (
        <button className="icon-button" type="button" aria-label="Закрыть уведомление" onClick={onClose}>
          <X size={18} aria-hidden />
        </button>
      )}
    </aside>
  );
}

export function SaveManagementPanel({
  account,
  onImport
}: {
  account: AccountState;
  onImport: (raw: string) => { ok: boolean; message: string };
}) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);
  const [hasRecoverySource, setHasRecoverySource] = useState(() => loadRecoverySource() !== null);

  function handleExport() {
    const result = exportAccount(account);
    if (!result.ok) {
      setIsError(true);
      setMessage("Не удалось подготовить файл сохранения.");
      return;
    }

    if (!downloadText(result.data, `starlit-covenant-save-v${result.schemaVersion}.json`, "application/json")) {
      setIsError(true);
      setMessage("Браузер не смог подготовить файл сохранения.");
      return;
    }
    setIsError(false);
    setMessage("Резервная копия подготовлена.");
  }

  function handleRecoverySourceExport() {
    const raw = loadRecoverySource();
    if (raw === null) {
      setHasRecoverySource(false);
      setIsError(true);
      setMessage("Исходная запись восстановления больше не найдена.");
      return;
    }
    if (!downloadText(raw, "starlit-covenant-recovery-source.txt", "text/plain")) {
      setIsError(true);
      setMessage("Браузер не смог подготовить исходную запись восстановления.");
      return;
    }
    setIsError(false);
    setMessage("Исходная запись восстановления подготовлена для выгрузки.");
  }

  function handleRecoverySourceClear() {
    clearRecoverySource();
    setHasRecoverySource(false);
    setIsError(false);
    setMessage("Исходная запись восстановления удалена.");
  }

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) {
      return;
    }
    if (file.size > MAX_SAVE_IMPORT_BYTES) {
      setIsError(true);
      setMessage("Файл сохранения слишком большой. Максимальный размер — 2 МБ.");
      return;
    }
    try {
      const result = onImport(await file.text());
      setIsError(!result.ok);
      setMessage(result.message);
    } catch {
      setIsError(true);
      setMessage("Не удалось прочитать выбранный файл.");
    }
  }

  return (
    <section className="save-management-panel" aria-labelledby="save-management-title">
      <div>
        <p className="eyebrow">Резервная копия</p>
        <h2 id="save-management-title">Сохранение и перенос прогресса</h2>
        <p>Экспорт остаётся на вашем компьютере. При импорте структура и игровые идентификаторы проверяются до записи.</p>
      </div>
      <div className="save-management-actions">
        <button className="secondary-action" type="button" onClick={handleExport}>
          <Download size={18} aria-hidden />
          Экспортировать
        </button>
        <button className="secondary-action" type="button" onClick={() => fileInputRef.current?.click()}>
          <Upload size={18} aria-hidden />
          Импортировать
        </button>
        <input ref={fileInputRef} className="visually-hidden" type="file" accept="application/json,.json" onChange={handleFileChange} />
      </div>
      {hasRecoverySource && (
        <div className="save-recovery-source lore-panel" role="status">
          <p>Исходный несовместимый или повреждённый сейв сохранён отдельно и не перезаписан восстановленным профилем.</p>
          <div className="save-management-actions">
            <button className="secondary-action" type="button" onClick={handleRecoverySourceExport}>
              <Download size={18} aria-hidden />
              Выгрузить исходник
            </button>
            <button className="ghost-action" type="button" onClick={handleRecoverySourceClear}>Удалить исходник</button>
          </div>
        </div>
      )}
      {message && <p className={isError ? "save-management-message error" : "save-management-message"} role={isError ? "alert" : "status"}>{message}</p>}
    </section>
  );
}

function downloadText(data: string, fileName: string, type: string): boolean {
  try {
    const blob = new Blob([data], { type });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = fileName;
    link.click();
    URL.revokeObjectURL(url);
    return true;
  } catch {
    return false;
  }
}
