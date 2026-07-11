import { createInitialAccount } from "./gacha";
import {
  CURRENT_SAVE_SCHEMA_VERSION,
  createPersistedAccount,
  decodeSavedAccount,
  freshAccountResult,
  storageUnavailableAccountResult
} from "./saveSchema";
import type { AccountState } from "./types";
import type { DecodedAccount, SaveRecoveryMetadata } from "./saveSchema";

export { CURRENT_SAVE_SCHEMA_VERSION } from "./saveSchema";
export type { DecodedAccount as AccountLoadResult, SaveLoadStatus, SaveRecoveryMetadata } from "./saveSchema";

export const ACCOUNT_SAVE_KEY = "starlit-covenant-save-v1";
export const ACCOUNT_RESET_BACKUP_KEY = "starlit-covenant-reset-backup-v2";
export const ACCOUNT_RECOVERY_SOURCE_KEY = "starlit-covenant-recovery-source-v2";

export type SaveAccountError = "quota-exceeded" | "storage-unavailable" | "serialization-failed";

export type SaveAccountResult =
  | { ok: true; schemaVersion: typeof CURRENT_SAVE_SCHEMA_VERSION }
  | { ok: false; schemaVersion: typeof CURRENT_SAVE_SCHEMA_VERSION; error: SaveAccountError };

export type ExportAccountResult =
  | { ok: true; schemaVersion: typeof CURRENT_SAVE_SCHEMA_VERSION; data: string }
  | { ok: false; schemaVersion: typeof CURRENT_SAVE_SCHEMA_VERSION; error: "serialization-failed" };

let lastLoadMetadata: SaveRecoveryMetadata = freshAccountResult().recovery;
let volatileRecoverySource: string | null = null;

/** Backwards-compatible account-only loader. Use loadAccountWithStatus for recovery UI. */
export function loadAccount(): AccountState {
  return loadAccountWithStatus().account;
}

export function loadAccountWithStatus(): DecodedAccount {
  const storage = getLocalStorage();
  if (!storage) {
    const result = storageUnavailableAccountResult();
    lastLoadMetadata = result.recovery;
    return result;
  }

  try {
    const raw = storage.getItem(ACCOUNT_SAVE_KEY);
    const result = raw === null ? freshAccountResult() : decodeSavedAccount(raw);
    if (raw !== null && shouldPreserveRecoverySource(result)) {
      preserveRecoverySource(storage, raw);
    }
    lastLoadMetadata = result.recovery;
    return result;
  } catch {
    const result = storageUnavailableAccountResult();
    lastLoadMetadata = result.recovery;
    return result;
  }
}

/** Returns a defensive copy containing no save values, only recovery diagnostics. */
export function getLastAccountLoadMetadata(): SaveRecoveryMetadata {
  return {
    ...lastLoadMetadata,
    repairedFields: [...lastLoadMetadata.repairedFields]
  };
}

/**
 * Saves a versioned, normalized payload. Storage/quota failures are reported to
 * the caller instead of escaping through a React effect.
 */
export function saveAccount(account: AccountState): SaveAccountResult {
  return writeAccount(ACCOUNT_SAVE_KEY, account);
}

export function backupAccountBeforeReset(account: AccountState): SaveAccountResult {
  return writeAccount(ACCOUNT_RESET_BACKUP_KEY, account);
}

export function loadResetBackup(): DecodedAccount | null {
  const storage = getLocalStorage();
  if (!storage) {
    return null;
  }
  try {
    const raw = storage.getItem(ACCOUNT_RESET_BACKUP_KEY);
    if (raw === null) {
      return null;
    }
    const decoded = decodeSavedAccount(raw);
    // An undo backup is allowed to replace a healthy active save. Never offer
    // a synthetic fresh account recovered from corrupt backup bytes as that
    // destructive replacement.
    return decoded.status === "recovered" ? null : decoded;
  } catch {
    return null;
  }
}

export function clearResetBackup(): void {
  try {
    getLocalStorage()?.removeItem(ACCOUNT_RESET_BACKUP_KEY);
  } catch {
    // The active save remains untouched when optional backup cleanup fails.
  }
}

/** Returns the original unreadable/unsupported save bytes, never normalized account data. */
export function loadRecoverySource(): string | null {
  try {
    return getLocalStorage()?.getItem(ACCOUNT_RECOVERY_SOURCE_KEY) ?? volatileRecoverySource;
  } catch {
    return volatileRecoverySource;
  }
}

export function clearRecoverySource(): void {
  volatileRecoverySource = null;
  try {
    getLocalStorage()?.removeItem(ACCOUNT_RECOVERY_SOURCE_KEY);
  } catch {
    // Optional forensic backup cleanup must not affect the active account.
  }
}

function writeAccount(key: string, account: AccountState): SaveAccountResult {
  const exported = exportAccount(account);
  if (!exported.ok) {
    return exported;
  }

  const storage = getLocalStorage();
  if (!storage) {
    return { ok: false, schemaVersion: CURRENT_SAVE_SCHEMA_VERSION, error: "storage-unavailable" };
  }

  try {
    storage.setItem(key, exported.data);
    return { ok: true, schemaVersion: CURRENT_SAVE_SCHEMA_VERSION };
  } catch (error) {
    return {
      ok: false,
      schemaVersion: CURRENT_SAVE_SCHEMA_VERSION,
      error: isQuotaError(error) ? "quota-exceeded" : "storage-unavailable"
    };
  }
}

function shouldPreserveRecoverySource(result: DecodedAccount): boolean {
  return (
    result.recovery.reason === "invalid-json" ||
    result.recovery.reason === "invalid-shape" ||
    result.recovery.reason === "unsupported-version"
  );
}

function preserveRecoverySource(storage: Storage, raw: string): void {
  volatileRecoverySource = raw;
  try {
    storage.setItem(ACCOUNT_RECOVERY_SOURCE_KEY, raw);
  } catch {
    // If quota is exhausted, the active-key overwrite will fail too; keeping
    // this in memory still lets the current session export the source bytes.
  }
}

export function exportAccount(account: AccountState): ExportAccountResult {
  try {
    return {
      ok: true,
      schemaVersion: CURRENT_SAVE_SCHEMA_VERSION,
      data: JSON.stringify(createPersistedAccount(account))
    };
  } catch {
    return { ok: false, schemaVersion: CURRENT_SAVE_SCHEMA_VERSION, error: "serialization-failed" };
  }
}

/** Parses and normalizes an exported or legacy save without mutating storage. */
export function importAccount(raw: string): DecodedAccount {
  return decodeSavedAccount(raw);
}

/** Keeps the legacy return type; callers needing write status can save explicitly. */
export function resetAccount(): AccountState {
  const account = createInitialAccount();
  saveAccount(account);
  return account;
}

export function resetAccountWithStatus(): { account: AccountState; save: SaveAccountResult } {
  const account = createInitialAccount();
  return { account, save: saveAccount(account) };
}

function getLocalStorage(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

function isQuotaError(error: unknown): boolean {
  if (typeof DOMException !== "undefined" && error instanceof DOMException) {
    return error.name === "QuotaExceededError" || error.name === "NS_ERROR_DOM_QUOTA_REACHED" || error.code === 22 || error.code === 1014;
  }
  return isErrorLike(error) && (error.name === "QuotaExceededError" || error.name === "NS_ERROR_DOM_QUOTA_REACHED");
}

function isErrorLike(value: unknown): value is { name: string } {
  return typeof value === "object" && value !== null && "name" in value && typeof value.name === "string";
}
