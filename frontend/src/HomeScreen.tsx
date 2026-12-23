import { useEffect, useState } from "react";
import { api } from "./api.ts";

type Order = { id: string; marketSymbol: string; side: "buy" | "sell"; qty: number; createdAt: string };
type Props = { onLogout: () => void };

// Shown after any kind of login. GET /orders needs the token,
// so seeing your orders here proves the token works.
export default function HomeScreen({ onLogout }: Props) {
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api<Order[]>("/orders")
      .then(setOrders)
      .catch((err: Error) => {
        // Token expired or revoked → back to the login screen.
        if (err.message.toLowerCase().includes("log in") || err.message.includes("token")) onLogout();
        else setError(err.message);
      });
  }, [onLogout]);

  async function logout() {
    try {
      await api("/auth/logout", "POST");
    } finally {
      onLogout();
    }
  }

  return (
    <section className="card wide">
      <div className="row">
        <h1>You're logged in</h1>
        <button className="button secondary small" onClick={logout}>Log out</button>
      </div>

      <h2>Your orders</h2>
      {error && <p className="message error">{error}</p>}
      {orders === null && !error && <p className="hint">Loading…</p>}
      {orders?.length === 0 && <p className="hint">No orders yet.</p>}
      {orders && orders.length > 0 && (
        <table className="orders">
          <thead>
            <tr><th>Market</th><th>Side</th><th className="num">Qty</th><th>Placed</th></tr>
          </thead>
          <tbody>
            {orders.map((order) => (
              <tr key={order.id}>
                <td>{order.marketSymbol}</td>
                <td className={order.side}>{order.side}</td>
                <td className="num">{order.qty}</td>
                <td>{new Date(order.createdAt).toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
