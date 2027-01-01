export type DerivedRoundTrip = {
  symbol: string;
  direction: "LONG" | "SHORT";
  entryTime: Date;
  exitTime: Date | null;
  entryPrice: number;
  exitPrice: number | null;
  quantity: number;
  grossPnl: number | null;
  netPnl: number | null;
  rMultiple: number | null;
  mae: number | null;
  mfe: number | null;
  strategy: string | null;
  notes: string | null;
};

type ExecutionInput = {
  symbol: string;
  side: "BUY" | "SELL";
  quantity: number;
  price: number;
  commission: number;
  executedAt: Date;
};

type FifoLot = {
  quantity: number;
  price: number;
  entryTime: Date;
  remainingCommission: number;
};

type Position = {
  direction: "LONG" | "SHORT";
  quantity: number;
  averagePrice: number;
  entryTime: Date;
  remainingCommission: number;
};

const EPSILON = 1e-10;

function positiveQuantity(quantity: number): number {
  return quantity > EPSILON ? quantity : 0;
}

function grossPnl(
  direction: "LONG" | "SHORT",
  quantity: number,
  entryPrice: number,
  exitPrice: number,
): number {
  const multiplier = direction === "LONG" ? 1 : -1;
  return (exitPrice - entryPrice) * quantity * multiplier;
}

export function buildRoundTrips(
  executions: ExecutionInput[],
  method: "FIFO" | "AVERAGE" = "FIFO",
): DerivedRoundTrip[] {
  const ordered = [...executions].sort((left, right) => {
    const leftTime = left.executedAt.getTime();
    const rightTime = right.executedAt.getTime();
    if (leftTime !== rightTime) return leftTime - rightTime;
    return left.symbol.localeCompare(right.symbol);
  });

  const grouped = new Map<string, ExecutionInput[]>();
  for (const execution of ordered) {
    const symbolExecutions = grouped.get(execution.symbol) ?? [];
    symbolExecutions.push(execution);
    grouped.set(execution.symbol, symbolExecutions);
  }

  const roundTrips: DerivedRoundTrip[] = [];
  for (const [symbol, symbolExecutions] of grouped) {
    if (method === "AVERAGE") {
      buildAverageRoundTrips(symbol, symbolExecutions, roundTrips);
    } else {
      buildFifoRoundTrips(symbol, symbolExecutions, roundTrips);
    }
  }

  return roundTrips.sort((left, right) => left.entryTime.getTime() - right.entryTime.getTime());
}

function buildFifoRoundTrips(
  symbol: string,
  executions: ExecutionInput[],
  roundTrips: DerivedRoundTrip[],
): void {
  let lots: FifoLot[] = [];
  let direction: "LONG" | "SHORT" | null = null;

  for (const execution of executions) {
    const executionQuantity = positiveQuantity(execution.quantity);
    if (!executionQuantity) continue;

    const executionDirection: "LONG" | "SHORT" =
      execution.side === "BUY" ? "LONG" : "SHORT";

    if (direction === null || direction === executionDirection) {
      lots.push({
        quantity: executionQuantity,
        price: execution.price,
        entryTime: execution.executedAt,
        remainingCommission: execution.commission,
      });
      direction = executionDirection;
      continue;
    }

    let remaining = executionQuantity;

    while (remaining > EPSILON && lots.length > 0) {
      const lot = lots[0];
      const closedQuantity = Math.min(remaining, lot.quantity);
      const closingCommission =
        execution.commission * (closedQuantity / executionQuantity);
      const entryCommission =
        lot.remainingCommission * (closedQuantity / lot.quantity);
      const pnl = grossPnl(direction, closedQuantity, lot.price, execution.price);
      const netPnl = pnl - entryCommission - closingCommission;

      roundTrips.push({
        symbol,
        direction,
        entryTime: lot.entryTime,
        exitTime: execution.executedAt,
        entryPrice: lot.price,
        exitPrice: execution.price,
        quantity: closedQuantity,
        grossPnl: pnl,
        netPnl,
        rMultiple:
          lot.price * closedQuantity > 0
            ? netPnl / (lot.price * closedQuantity)
            : null,
        mae: null,
        mfe: null,
        strategy: null,
        notes: null,
      });

      remaining = positiveQuantity(remaining - closedQuantity);
      lot.quantity = positiveQuantity(lot.quantity - closedQuantity);
      lot.remainingCommission = positiveQuantity(
        lot.remainingCommission - entryCommission,
      );
      if (lot.quantity <= EPSILON) lots.shift();
    }

    if (lots.length === 0) {
      direction = null;
    }

    if (remaining > EPSILON) {
      direction = executionDirection;
      lots = [
        {
          quantity: remaining,
          price: execution.price,
          entryTime: execution.executedAt,
          remainingCommission:
            execution.commission * (remaining / executionQuantity),
        },
      ];
    }
  }

  if (lots.length > 0 && direction !== null) {
    for (const lot of lots) {
      roundTrips.push({
        symbol,
        direction,
        entryTime: lot.entryTime,
        exitTime: null,
        entryPrice: lot.price,
        exitPrice: null,
        quantity: lot.quantity,
        grossPnl: null,
        netPnl: null,
        rMultiple: null,
        mae: null,
        mfe: null,
        strategy: null,
        notes: null,
      });
    }
  }
}

function buildAverageRoundTrips(
  symbol: string,
  executions: ExecutionInput[],
  roundTrips: DerivedRoundTrip[],
): void {
  let position: Position | null = null;

  for (const execution of executions) {
    const executionQuantity = positiveQuantity(execution.quantity);
    if (!executionQuantity) continue;

    const executionDirection: "LONG" | "SHORT" =
      execution.side === "BUY" ? "LONG" : "SHORT";

    if (position === null || position.direction === executionDirection) {
      if (position === null) {
        position = {
          direction: executionDirection,
          quantity: executionQuantity,
          averagePrice: execution.price,
          entryTime: execution.executedAt,
          remainingCommission: execution.commission,
        };
      } else {
        const combinedQuantity = position.quantity + executionQuantity;
        position.averagePrice =
          (position.averagePrice * position.quantity +
            execution.price * executionQuantity) /
          combinedQuantity;
        position.quantity = combinedQuantity;
        position.remainingCommission += execution.commission;
      }
      continue;
    }

    let remaining = executionQuantity;

    while (remaining > EPSILON && position !== null) {
      const closedQuantity = Math.min(remaining, position.quantity);
      const closingCommission =
        execution.commission * (closedQuantity / executionQuantity);
      const entryCommission =
        position.remainingCommission * (closedQuantity / position.quantity);
      const pnl = grossPnl(
        position.direction,
        closedQuantity,
        position.averagePrice,
        execution.price,
      );
      const netPnl = pnl - entryCommission - closingCommission;

      roundTrips.push({
        symbol,
        direction: position.direction,
        entryTime: position.entryTime,
        exitTime: execution.executedAt,
        entryPrice: position.averagePrice,
        exitPrice: execution.price,
        quantity: closedQuantity,
        grossPnl: pnl,
        netPnl,
        rMultiple:
          position.averagePrice * closedQuantity > 0
            ? netPnl / (position.averagePrice * closedQuantity)
            : null,
        mae: null,
        mfe: null,
        strategy: null,
        notes: null,
      });

      remaining = positiveQuantity(remaining - closedQuantity);
      position.quantity = positiveQuantity(position.quantity - closedQuantity);
      position.remainingCommission = positiveQuantity(
        position.remainingCommission - entryCommission,
      );

      if (position.quantity <= EPSILON) position = null;
    }

    if (remaining > EPSILON) {
      position = {
        direction: executionDirection,
        quantity: remaining,
        averagePrice: execution.price,
        entryTime: execution.executedAt,
        remainingCommission:
          execution.commission * (remaining / executionQuantity),
      };
    }
  }

  if (position !== null) {
    roundTrips.push({
      symbol,
      direction: position.direction,
      entryTime: position.entryTime,
      exitTime: null,
      entryPrice: position.averagePrice,
      exitPrice: null,
      quantity: position.quantity,
      grossPnl: null,
      netPnl: null,
      rMultiple: null,
      mae: null,
      mfe: null,
      strategy: null,
      notes: null,
    });
  }
}
