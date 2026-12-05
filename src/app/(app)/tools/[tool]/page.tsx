import { notFound } from "next/navigation";
import Link from "next/link";
import { TOOLS, toolBySlug } from "@/lib/tools/registry";
import { toolAssets } from "@/lib/tools/assets";
import { loadMetrics } from "@/lib/data";
import { pageData } from "@/lib/server/data";
import DcaTool from "@/components/tools/DcaTool";
import ExitTool from "@/components/tools/ExitTool";
import ForwardReturnsTool from "@/components/tools/ForwardReturnsTool";
import PortfolioTool from "@/components/tools/PortfolioTool";

export const dynamicParams = false;

export function generateStaticParams() {
  return TOOLS.map((t) => ({ tool: t.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ tool: string }> }) {
  const { tool } = await params;
  const def = toolBySlug(tool);
  return def ? { title: `${def.title} · Burrito`, description: def.description } : {};
}

export default async function ToolPage({ params }: { params: Promise<{ tool: string }> }) {
  const { tool } = await params;
  const def = toolBySlug(tool);
  if (!def) notFound();
  const { assets, through } = await pageData(() => ({
    assets: toolAssets(),
    through: loadMetrics().updatedThrough,
  }));

  let body: React.ReactNode;
  switch (def.slug) {
    case "dca":
      body = <DcaTool assets={assets} />;
      break;
    case "exit-strategy":
      body = <ExitTool assets={assets} />;
      break;
    case "forward-returns":
      body = <ForwardReturnsTool assets={assets} />;
      break;
    case "portfolio":
      body = <PortfolioTool assets={assets} />;
      break;
    default:
      notFound();
  }

  return (
    <main className="px-4 py-6 sm:px-8 sm:py-8">
      <header className="mb-6">
        <div className="font-mono text-[10px] uppercase tracking-[0.15em] text-faint">
          <Link href="/tools" className="transition-colors hover:text-fg">
            Tools
          </Link>{" "}
          · {def.title}
        </div>
        <h1 className="mt-1 font-display text-3xl font-bold tracking-tight">{def.title}</h1>
        <p className="mt-1.5 max-w-2xl text-sm text-muted">{def.description}</p>
      </header>

      {body}

      <div className="mt-10 grid max-w-5xl gap-8 border-t border-line pt-6 lg:grid-cols-[3fr_2fr]">
        <section>
          <h2 className="mb-3 font-mono text-[10px] uppercase tracking-[0.15em] text-faint">How this works</h2>
          <div className="space-y-3 text-sm leading-relaxed text-muted">
            {def.explanation.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>
        </section>
        <section>
          <h2 className="mb-3 font-mono text-[10px] uppercase tracking-[0.15em] text-faint">Assumptions</h2>
          <ul className="list-disc space-y-2 pl-4 text-sm leading-relaxed text-muted marker:text-faint">
            {def.assumptions.map((a, i) => (
              <li key={i}>{a}</li>
            ))}
          </ul>
        </section>
      </div>

      <footer className="mt-8 text-xs text-faint">
        data through {through} · computed in your browser · not financial advice
      </footer>
    </main>
  );
}
