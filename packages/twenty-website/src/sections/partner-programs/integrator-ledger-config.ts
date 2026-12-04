// The slider's stops: fine steps for a small book, wider ones as it grows,
// so 5 to 5,000 seats fit one straight track and each stop is a round
// number. Each segment starts one step past the previous one's end.
const SEAT_SEGMENTS = [
  { from: 5, to: 100, step: 5 },
  { from: 125, to: 500, step: 25 },
  { from: 550, to: 1000, step: 50 },
  { from: 1100, to: 5000, step: 100 },
] as const;

const SEAT_STOPS: readonly number[] = SEAT_SEGMENTS.flatMap(
  ({ from, to, step }) =>
    Array.from(
      { length: Math.floor((to - from) / step) + 1 },
      (_, index) => from + index * step,
    ),
);

// TODO(@jocelyncaron): confirm the estimate's price and constants with the content owner.
export const INTEGRATOR_LEDGER: {
  commissionRate: number;
  months: number;
  seatPricePerMonth: number;
  seatStops: readonly number[];
  defaultSeats: number;
} = {
  commissionRate: 0.2,
  months: 12,
  seatPricePerMonth: 39,
  seatStops: SEAT_STOPS,
  // must be one of the stops
  defaultSeats: 60,
};
