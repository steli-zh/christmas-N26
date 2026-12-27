"use strict";
// Locks and unlocks the final message with the secret code (AES-GCM, key from PBKDF2).
const Lock = (() => {
  const ROUNDS = 600000;
  const toText = (bytes) => btoa(String.fromCharCode(...bytes));
  const toBytes = (text) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
  async function key(code, salt) {
    const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(code), "PBKDF2", false, ["deriveKey"]);
    return crypto.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt, iterations: ROUNDS }, base,
      { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
  }
  return {
    async lock(gift, code) {
      const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
      const data = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await key(code, salt), new TextEncoder().encode(JSON.stringify(gift)));
      return [salt, iv, new Uint8Array(data)].map(toText).join(".");
    },
    // Throws if the code is wrong.
    async unlock(locked, code) {
      const [salt, iv, data] = locked.split(".").map(toBytes);
      const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv }, await key(code, salt), data);
      return JSON.parse(new TextDecoder().decode(plain));
    }
  };
})();
