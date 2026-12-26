import {prisma} from "./db.ts";
import { OrderBook } from "./orderbook.ts";

// One order book per market, kept in memory while the server runs.
const books = new Map<string, OrderBook>();

export function getBook(symbol: string): OrderBook {
  let book = books.get(symbol);
  if (!book) {
    book = new OrderBook();
    books.set(symbol, book);
  }
  return book;
}

export async function loadBook(symbol: string): Promise<number>{
  const openOrders = await prisma.order.findMany({
    where: {marketSymbol: symbol, status:"open"},
    orderBy: {createdAt: "asc"},
  })
  const book = new OrderBook();
  for(const order of openOrders){
    book.add({
      id:order.id,
      userId: order.userId,
      side: order.side,
      price: order.price,
      qty: order.qty - order.filledQty,
    })
  }
  books.set(symbol, book);
  return openOrders.length;
}

const queues = new Map<string, Promise<unknown>>();

export function inOrder<T>(symbol: string, task: () => Promise<T>): Promise<T> {
  const previous = queues.get(symbol) ?? Promise.resolve();
  const next = previous.catch(() => {}).then(task);
  queues.set(symbol, next);
  return next;
}