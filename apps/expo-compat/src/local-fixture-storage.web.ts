// The web demo does not need SQLite/WASM. This store contains synthetic retry
// requests only and is accessed after hydration, never during static rendering.
const storage = {
  async getItem(key: string) { return localStorage.getItem(key); },
  async setItem(key: string, value: string) { localStorage.setItem(key, value); },
  async removeItem(key: string) { localStorage.removeItem(key); },
};
export default storage;
