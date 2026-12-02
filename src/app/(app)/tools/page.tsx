import Link from "next/link";
import { TOOLS } from "@/lib/tools/registry";

export const metadata = { title: "Tools · Burrito" };

export default function ToolsIndex() {
  return (
    <main className="px-4 py-6 sm:px-8 sm:py-8">
      <header className="mb-6">
        <div className="font-mono text-[10px] uppercase tracking-[0.15em] text-faint">Tools</div>
        <h1 className="mt-1 font-display text-3xl font-bold tracking-tight">Simulators and backtests</h1>
        <p className="mt-1.5 max-w-2xl text-sm text-muted">
          Run your own numbers on the same daily prices and risk metric the charts use. Everything computes in your
          browser; nothing is sent anywhere.
        </p>
      </header>
      <div className="grid gap-3 sm:grid-cols-2">
        {TOOLS.map((t) => (
          <Link
            key={t.slug}
            href={`/tools/${t.slug}`}
            className="papel-edge rounded-lg border border-line bg-surface/50 p-5 transition-colors hover:border-faint/60 hover:bg-raise"
          >
            <div className="font-display text-lg font-bold tracking-tight text-fg">{t.title}</div>
            <p className="mt-1.5 text-sm leading-relaxed text-muted">{t.description}</p>
          </Link>
        ))}
      </div>
      <p className="mt-8 max-w-2xl text-xs text-faint">
        Simulations replay history with simplifying assumptions, listed on each tool&apos;s page. They are not a
        forecast and not financial advice.
      </p>
    </main>
  );
}
