import { pnl } from "./trading.ts";
import {DUST,type OrderSide} from "./orderbook.ts";
export type Pos = {
    side: OrderSide;
    qty: number;
    entryPrice: number;
    margin: number;
}
export type PosFill = {
    side: OrderSide;
    qty: number;
    price: number;
    margin: number;
}
export type FillResult = {
    position: Pos | null;
    realizedPnl: number;
    released: number;
}

export function direction(side:OrderSide){
    return side==="buy"? "long": "short";
}
export function applyFill(pos: Pos | null, fill: PosFill):FillResult {
    if(!pos || pos.side === fill.side){
        const oldQty = pos?.qty ?? 0;
        const qty = oldQty + fill.qty;
        const entryPrice = ((pos?.entryPrice ?? 0)* oldQty+fill.price*fill.qty)/qty;
        const margin = (pos?.margin ?? 0)+fill.margin;
        return{
            position:{
                side: fill.side,
                qty,
                entryPrice,
                margin
            }, realizedPnl:0,released:0
        };

    }
    //Shrink
const closeQty = Math.min(pos.qty, fill.qty);
const realizedPnl = pnl(direction(pos.side),closeQty,pos.entryPrice, fill.price);
const posMarginFreed = pos.margin * (closeQty/pos.qty);
const fillMarginFreed = fill.margin * (closeQty/fill.qty);
const leftQty = pos.qty - closeQty;

if(fill.qty - closeQty <=DUST){
    const position = leftQty <=DUST ? null : { ...pos,qty: leftQty, margin: pos.margin - posMarginFreed};
    return {position, realizedPnl, released: posMarginFreed + fillMarginFreed};
}
const openQty = fill.qty - closeQty;
const position = {
    side: fill.side,
    qty: openQty,
    entryPrice:fill.price,
    margin: fill.margin - fillMarginFreed
}
return {
    position,
    realizedPnl,
    released:posMarginFreed+fillMarginFreed
};
}