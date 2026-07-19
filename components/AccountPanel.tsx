"use client";

interface AccountPanelProps {
  balance: number;
  floatingPnl: number;
  equity: number;
  marginUsed: number;
}

function money(v: number): string {
  const sign = v < 0 ? "-" : "";
  return sign + "$" + Math.abs(v).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function Row({ label, value, tone }: { label: string; value: string; tone?: "buy" | "sell" }) {
  return (
    <div className="flex justify-between py-0.5 text-gray-400">
      <span>{label}</span>
      <b className={tone === "buy" ? "text-buy" : tone === "sell" ? "text-sell" : "text-gray-100"}>{value}</b>
    </div>
  );
}

export default function AccountPanel({ balance, floatingPnl, equity, marginUsed }: AccountPanelProps) {
  return (
    <section className="rounded-lg border border-border bg-panelAlt p-3 font-mono text-xs">
      <Row label="Balance" value={money(balance)} />
      <Row
        label="Floating P/L"
        value={(floatingPnl >= 0 ? "+" : "") + money(floatingPnl)}
        tone={floatingPnl > 0 ? "buy" : floatingPnl < 0 ? "sell" : undefined}
      />
      <Row label="Equity" value={money(equity)} />
      <Row label="Margin used" value={money(marginUsed)} />
    </section>
  );
}
