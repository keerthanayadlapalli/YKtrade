import { useCallback, useEffect, useState } from "react";
import { getToken, saveToken, clearToken } from "./api.ts";
import LoginScreen from "./LoginScreen.tsx";
import HomeScreen from "./HomeScreen.tsx";

// After GitHub or Google login, the API sends the browser back to
// http://localhost:5173/#token=... — pick the token up and clean the address bar.
function takeTokenFromAddress(): string | null {
  const match = window.location.hash.match(/token=([^&]+)/);
  if (!match) return null;
  window.history.replaceState(null, "", window.location.pathname);
  return match[1];
}

export default function App() {
  const [token, setToken] = useState<string | null>(getToken);

  useEffect(() => {
    const fromAddress = takeTokenFromAddress();
    if (fromAddress) {
      saveToken(fromAddress);
      setToken(fromAddress);
    }
  }, []);

  function handleLogin(newToken: string) {
    saveToken(newToken);
    setToken(newToken);
  }

  const handleLogout = useCallback(() => {
    clearToken();
    setToken(null);
  }, []);

  return (
    <main className="page">
      <header className="brand">
        <span className="logo">YK</span>
        <span>YKtrade</span>
      </header>
      {token ? <HomeScreen onLogout={handleLogout} /> : <LoginScreen onLogin={handleLogin} />}
    </main>
  );
}
