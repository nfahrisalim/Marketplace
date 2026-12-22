const wholePrice = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

const exactPrice = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

export function formatPrice(price: number): string {
  if (price === 0) return "Free";
  return (Number.isInteger(price) ? wholePrice : exactPrice).format(price);
}

const UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
  ["year", 31_536_000],
  ["month", 2_592_000],
  ["week", 604_800],
  ["day", 86_400],
  ["hour", 3_600],
  ["minute", 60],
];

const relativeTime = new Intl.RelativeTimeFormat("en-US");

export function formatTimeAgo(isoDate: string, now: number): string {
  const seconds = Math.floor((now - new Date(isoDate).getTime()) / 1000);
  for (const [unit, size] of UNITS) {
    if (seconds >= size) {
      return relativeTime.format(-Math.floor(seconds / size), unit);
    }
  }
  return "just now";
}
