import { useCallback, useEffect, useState } from "react";
import { api } from "./api.ts";
import OrderBookPanel from "./OrderBookPanel.tsx";
import OrderForm from "./OrderForm.tsx";
import TradesPanel from "./TradesPanel.tsx";
import AccountPanel from "./AccountPanel.tsx";
import PositionsPanel from "./PositionsPanel.tsx";
import type { Balance, Book, Market, Order, Position, Trade } from "./types.ts";

type Props = { onLogout: () => void };

const REFRESH_MS = 2000;

function isLoggedOutError(err: Error): boolean {
  const text = err.message.toLowerCase();
  return text.includes("log in") || text.includes("token");
}

export default function HomeScreen({ onLogout }: Props) {
  const [markets, setMarkets] = useState<Market[]>([]);
  const [market, setMarket] = useState("BTCUSDT");
  const [book, setBook] = useState<Book | null>(null);
  const [trades, setTrades] = useState<Trade[] | null>(null);
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [price, setPrice] = useState("");
  const [markPrice, setMarkPrice] = useState<number | null>(null);
  const [balance, setBalance] = useState<Balance | null>(null);
  const [positions, setPositions] = useState<Position[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api<Market[]>("/markets").then(setMarkets).catch(() => {});
  }, []);

  // Book and recent trades for the selected market.
  const loadBook = useCallback(() => {
    api<Book>(`/orderbook/${market}`).then(setBook).catch((err: Error) => setError(err.message));
    api<Trade[]>(`/trades/${market}`).then(setTrades).catch(() => {});
    // Live mark price from Binance (via our backend). 503 = no live price right now.
    api<{ markPrice: number }>(`/prices/${market}`)
      .then((r) => setMarkPrice(r.markPrice))
      .catch(() => setMarkPrice(null));
  }, [market]);

  const loadAccount = useCallback(() => {
    api<Balance>("/balance").then(setBalance).catch(() => {});
    api<Position[]>("/positions").then(setPositions).catch(() => {});
  }, []);

  const loadOrders = useCallback(() => {
    api<Order[]>("/orders")
      .then(setOrders)
      .catch((err: Error) => (isLoggedOutError(err) ? onLogout() : setError(err.message)));
  }, [onLogout]);

  // Refresh the book every 2 seconds so you see other users' orders too.
  // (Day 14 replaces this polling with WebSockets: the server pushes changes.)
  useEffect(() => {
    setBook(null);
    setTrades(null);
    setMarkPrice(null);
    loadBook();
    loadAccount();
    const timer = setInterval(() => {
      loadBook();
      loadOrders();
      loadAccount();
    }, REFRESH_MS);
    return () => clearInterval(timer);
  }, [loadBook, loadOrders, loadAccount]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  function refreshAll() {
    loadBook();
    loadOrders();
    loadAccount();
  }

  async function cancel(id: string) {
    try {
      await api(`/orders/${id}`, "DELETE");
      refreshAll();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function logout() {
    try {
      await api("/auth/logout", "POST");
    } finally {
      onLogout();
    }
  }

  const marketOrders = orders?.filter((o) => o.marketSymbol === market) ?? null;
  const maxLeverage = markets.find((m) => m.symbol === market)?.maxLeverage ?? 10;

  return (
    <div className="trade">
      <div className="toolbar">
        <div className="toolbar-left">
        <div className="market-tabs">
          {(markets.length ? markets.map((m) => m.symbol) : ["BTCUSDT", "ETHUSDT"]).map((symbol) => (
            <button key={symbol} className={symbol === market ? "tab active" : "tab"} onClick={() => { setMarket(symbol); setPrice(""); }}>
              {symbol}
            </button>
          ))}
        </div>
        <div className="mark">
          <span className="hint">Mark</span>
          <strong>{markPrice === null ? "—" : markPrice.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong>
          <span className="hint">Binance</span>
        </div>
        </div>
        <button className="button secondary small" onClick={logout}>Log out</button>
      </div>

      {error && <p className="message error" onClick={() => setError("")}>{error}</p>}

      <div className="trade-grid">
        <OrderBookPanel book={book} onPickPrice={(p) => setPrice(String(p))} />
        <div className="stack">
          <AccountPanel balance={balance} onDeposited={refreshAll} />
          <OrderForm market={market} maxLeverage={maxLeverage} markPrice={markPrice} price={price} onPriceChange={setPrice} onPlaced={refreshAll} />
          <TradesPanel trades={trades} />
        </div>
      </div>

      <PositionsPanel positions={positions} />

      <div className="panel">
        <h2 className="panel-title">My {market} orders</h2>
        {marketOrders === null && <p className="hint">Loading…</p>}
        {marketOrders?.length === 0 && <p className="hint">No orders in this market yet.</p>}
        {marketOrders && marketOrders.length > 0 && (
          <table className="orders">
            <thead>
              <tr><th>Side</th><th className="num">Price</th><th className="num">Filled / Qty</th><th>Status</th><th>Placed</th><th></th></tr>
            </thead>
            <tbody>
              {marketOrders.map((order) => (
                <tr key={order.id}>
                  <td className={order.side}>{order.side}</td>
                  <td className="num">{order.price.toLocaleString()}</td>
                  <td className="num">{+order.filledQty.toFixed(8)} / {order.qty}</td>
                  <td><span className={`status ${order.status}`}>{statusLabel(order)}</span></td>
                  <td>{new Date(order.createdAt).toLocaleString()}</td>
                  <td className="num">
                    {order.status === "open" && <button className="link" onClick={() => cancel(order.id)}>Cancel</button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

function statusLabel(order: Order): string {
  if (order.status === "open" && order.filledQty > 0) return "partly filled";
  return order.status;
}
