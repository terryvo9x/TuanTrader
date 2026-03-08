import { create } from 'zustand';

export type OrderType = 'BUY' | 'SELL';

export interface Position {
  id: string;
  type: OrderType;
  entryPrice: number;
  entryTime: number;
  size: number;
  sl?: number;
  tp?: number;
  pnl: number;
  status: 'PENDING' | 'OPEN' | 'CLOSED';
  closePrice?: number;
  closeTime?: number;
}

interface TradeState {
  balance: number;
  equity: number;
  positions: Position[];
  history: Position[];
  
  openPosition: (pos: Omit<Position, 'id' | 'pnl' | 'status'>) => string;
  closePosition: (id: string, closePrice: number, closeTime: number) => void;
  updatePosition: (id: string, updates: Partial<Position>) => void;
  updatePnL: (candle: { open: number; high: number; low: number; close: number; time: number }) => void;
  prevClose: number | null;
}

export const useTradeStore = create<TradeState>((set, get) => ({
  balance: 100000,
  equity: 100000,
  positions: [],
  history: [],
  prevClose: null,
  
  openPosition: (pos) => {
    const id = crypto.randomUUID();
    let positionSize = pos.size;
    
    // If SL is provided, calculate size based on risk
    if (pos.sl && pos.entryPrice !== pos.sl) {
      const riskAmount = pos.size; // Size is used as risk amount in $ if SL is provided
      const pipDistance = Math.abs(pos.entryPrice - pos.sl);
      positionSize = riskAmount / pipDistance;
    }

    set((state) => ({
      positions: [...state.positions, { ...pos, id, size: positionSize, pnl: 0, status: 'PENDING' }]
    }));
    return id;
  },
  
  closePosition: (id, closePrice, closeTime) => set((state) => {
    const pos = state.positions.find(p => p.id === id);
    if (!pos) return state;
    
    const pnl = pos.status === 'PENDING' ? 0 : (pos.type === 'BUY' 
      ? (closePrice - pos.entryPrice) * pos.size 
      : (pos.entryPrice - closePrice) * pos.size);
      
    const closedPos: Position = { ...pos, status: 'CLOSED', closePrice, closeTime, pnl };
    
    return {
      positions: state.positions.filter(p => p.id !== id),
      history: [...state.history, closedPos],
      balance: state.balance + pnl,
      equity: state.balance + pnl // Reset equity after close
    };
  }),
  
  updatePosition: (id, updates) => set((state) => ({
    positions: state.positions.map(p => p.id === id ? { ...p, ...updates } : p)
  })),
  
  updatePnL: (candle) => set((state) => {
    let totalPnL = 0;
    const toClose: { id: string; price: number; pnl: number }[] = [];
    const prevClose = state.prevClose;
    
    const updatedPositions = state.positions.map(pos => {
      let currentPos = { ...pos };

      // Trigger PENDING orders
      if (currentPos.status === 'PENDING') {
        // Rule 5: A trade must only be evaluated starting from the candle AFTER the order creation time.
        // Condition: candle.time > entryTime (Candles before or AT entryTime must NOT trigger the order)
        if (candle.time <= currentPos.entryTime) {
          return currentPos;
        }

        let triggered = false;
        let fillPrice = currentPos.entryPrice;

        // Rule 4: Entry trigger conditions
        // BUY LIMIT: candle.low <= entryPrice
        // SELL LIMIT: candle.high >= entryPrice
        if (currentPos.type === 'BUY' && candle.low <= currentPos.entryPrice) {
          triggered = true;
          // Gap detection: if price gaps below entry, fill at open
          if (candle.open < currentPos.entryPrice) {
            fillPrice = candle.open;
          }
        } else if (currentPos.type === 'SELL' && candle.high >= currentPos.entryPrice) {
          triggered = true;
          // Gap detection: if price gaps above entry, fill at open
          if (candle.open > currentPos.entryPrice) {
            fillPrice = candle.open;
          }
        }

        if (triggered) {
          currentPos.status = 'OPEN';
          currentPos.entryPrice = fillPrice;
          // Rule 7: The candle that triggers the entry must NOT immediately close the trade.
          return { ...currentPos, pnl: 0 };
        } else {
          return currentPos;
        }
      }

      // Rule 6: SL / TP Logic - Only evaluated AFTER the position becomes OPEN.
      // (This part is only reached if status was already OPEN before this candle)
      let isClosed = false;
      let exitPrice = 0;
      
      if (currentPos.type === 'BUY') {
        // BUY: SL hit if candle.low <= SL, TP hit if candle.high >= TP
        if (currentPos.sl && candle.low <= currentPos.sl) {
          exitPrice = currentPos.sl;
          isClosed = true;
        } else if (currentPos.tp && candle.high >= currentPos.tp) {
          exitPrice = currentPos.tp;
          isClosed = true;
        }
      } else {
        // SELL: SL hit if candle.high >= SL, TP hit if candle.low <= TP
        if (currentPos.sl && candle.high >= currentPos.sl) {
          exitPrice = currentPos.sl;
          isClosed = true;
        } else if (currentPos.tp && candle.low <= currentPos.tp) {
          exitPrice = currentPos.tp;
          isClosed = true;
        }
      }

      if (isClosed) {
        const finalPnl = currentPos.type === 'BUY' 
          ? (exitPrice - currentPos.entryPrice) * currentPos.size 
          : (currentPos.entryPrice - exitPrice) * currentPos.size;
        toClose.push({ id: currentPos.id, price: exitPrice, pnl: finalPnl });
        return { ...currentPos, status: 'CLOSED' as const, pnl: finalPnl, closePrice: exitPrice, closeTime: candle.time };
      }

      const pnl = currentPos.type === 'BUY' 
        ? (candle.close - currentPos.entryPrice) * currentPos.size 
        : (currentPos.entryPrice - candle.close) * currentPos.size;
      totalPnL += pnl;
      return { ...currentPos, pnl };
    });

    const nextState: Partial<TradeState> = { prevClose: candle.close };

    if (toClose.length > 0) {
      let newBalance = state.balance;
      const newHistory = [...state.history];
      
      toClose.forEach(tc => {
        newBalance += tc.pnl;
        const pos = updatedPositions.find(p => p.id === tc.id);
        if (pos) {
          newHistory.push(pos);
        }
      });

      const remainingPositions = updatedPositions.filter(pos => !toClose.some(tc => tc.id === pos.id));

      return { 
        ...nextState,
        positions: remainingPositions, 
        history: newHistory,
        balance: newBalance,
        equity: newBalance + remainingPositions.reduce((acc, p) => acc + p.pnl, 0)
      };
    }

    return { ...nextState, positions: updatedPositions, equity: state.balance + totalPnL };
  })
}));
