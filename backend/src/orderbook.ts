export type OrderSide = "buy" | "sell";

export type BookOrder = {
    id: string;
    userId: string;
    side: OrderSide;
    price: number;
    qty: number;
}
export type Fill ={
  makerOrderId: string;
  takerOrderId: string;
  price: number;
  qty: number;
}
 export const DUST = 1e-9;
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
    place(order: BookOrder): Fill[]{
      const fills: Fill[] = [];
      const opposite = order.side === "buy" ? this.asks : this.bids;

      while(order.qty > DUST && opposite.length >0){
        const best = opposite[0];
        const crosses = order.side ==="buy" ? order.price>=best.price : order.price<= best.price;
        if(!crosses) break;

        const qty = Math.min(order.qty,best.qty);
        fills.push({
          makerOrderId: best.id,
          takerOrderId: order.id,
          price: best.price,
          qty
        });
        order.qty -= qty;
        best.qty -= qty;

        if(best.qty <=DUST){
          opposite.shift();
        }
      }

        if(order.qty > DUST){
          this.add(order);
        }
        return fills;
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

