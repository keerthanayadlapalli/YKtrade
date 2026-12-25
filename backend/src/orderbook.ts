export type OrderSide = "buy" | "sell";

export type BookOrder = {
    id: string;
    userId: string;
    side: OrderSide;
    price: number;
    qty: number;
}

export type PriceLevel = {
    price: number;
    qty: number;
}

export class OrderBook{
    bids: BookOrder[] = [];
    asks: BookOrder[] = [];

    add(order: BookOrder): void {
        const list = order.side ==="buy" ? this.bids : this.asks;
        const index = list.findIndex((other)=>
        order.side === "buy" ? order.price > other.price : order.price < other.price,
    );
     if(index === -1){
        list.push(order);
     }
     else{
        list.splice(index, 0, order);
     }
    }
     cancel(orderId : string): boolean {
        for(const list of [this.bids,this.asks]){
            const index = list.findIndex((order) =>order.id === orderId);
            if(index !== -1){
                list.splice(index, 1);
                return true;
            }
        }
        return false;
    }

    bestBid(): number | null {
        return this.bids[0]?.price ?? null;
    }
    bestAsk(): number | null {
    return this.asks[0]?.price ?? null;
  }

  spread(): number | null {
    const bid = this.bestBid();
    const ask = this.bestAsk();
    return bid === null || ask === null ? null : ask - bid;
  }

  depth(): { bids: PriceLevel[]; asks: PriceLevel[] } {
    return { bids: groupByPrice(this.bids), asks: groupByPrice(this.asks) };
  }
}

function groupByPrice(orders: BookOrder[]): PriceLevel[] {
  const levels: PriceLevel[] = [];
  for (const order of orders) {
    const last = levels[levels.length - 1];
    if (last && last.price === order.price) last.qty += order.qty;
    else levels.push({ price: order.price, qty: order.qty });
  }
  return levels;
}

