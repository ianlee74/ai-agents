import { safeStorage } from "electron";
import type { Vault } from "./ai/service.js";

/**
 * Secrets encrypted with the operating system's key store: DPAPI on Windows, the Keychain on
 * macOS, and the Secret Service (GNOME Keyring, KWallet) on Linux. On Linux with no key store
 * Electron falls back to a hard-coded key ("basic_text"), which isn't real protection, so the app
 * refuses to save secrets there instead.
 */
export const vault: Vault = {
  unavailable() {
    if (!safeStorage.isEncryptionAvailable()) return "This computer has no secure key storage.";
    if (process.platform === "linux" && safeStorage.getSelectedStorageBackend() === "basic_text")
      return "No key store (such as GNOME Keyring or KWallet) is running, so keys can't be stored securely.";
    return null;
  },
  encrypt: (text) => safeStorage.encryptString(text).toString("base64"),
  decrypt: (data) => safeStorage.decryptString(Buffer.from(data, "base64")),
};
