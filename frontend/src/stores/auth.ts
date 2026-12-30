import { create } from "zustand";

const TOKEN_KEY = "yktrade_token";

type AuthState = {
  token: string | null;
  setToken: (token: string) => void;
  clear: () => void;
};

/** The login token, mirrored to localStorage so a refresh keeps you logged in. */
export const useAuthStore = create<AuthState>((set) => ({
  token: localStorage.getItem(TOKEN_KEY),
  setToken: (token) => {
    localStorage.setItem(TOKEN_KEY, token);
    set({ token });
  },
  clear: () => {
    localStorage.removeItem(TOKEN_KEY);
    set({ token: null });
  },
}));

/** After GitHub or Google login the API sends the browser back to /#token=... */
export function takeTokenFromAddress(): string | null {
  const match = window.location.hash.match(/token=([^&]+)/);
  if (!match) return null;
  window.history.replaceState(null, "", window.location.pathname);
  return decodeURIComponent(match[1]);
}
