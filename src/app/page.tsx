import Link from "next/link";
import { ChartNoAxesColumn, Radio, Route } from "lucide-react";
import { ProductPreview } from "@/components/landing/product-preview";
import { Wordmark } from "@/components/layout/wordmark";

export const metadata = {
  title: "SupplyPilot | Paper shipment tracking",
  description: "Follow Dunder Mifflin paper shipments from dispatch to delivery.",
};

const features = [
  { icon: Radio, title: "Real-time tracking", body: "Follow a shipment as it moves between branches." },
  { icon: Route, title: "Shipment visibility", body: "Find its route, status and estimated arrival in one place." },
  { icon: ChartNoAxesColumn, title: "Analytics", body: "Compare dispatches and deliveries across the week." },
];

function Launch() {
  return <Link className="pilot-action" href="/dashboard">Launch Dashboard</Link>;
}

export default function Home() {
  return (
    <main>
      <header className="border-b">
        <nav aria-label="Main" className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-4 sm:px-8">
          <Wordmark />
          <a href="#features" className="hidden text-sm text-muted-foreground hover:underline sm:inline">Features</a>
          <Launch />
        </nav>
      </header>
      <section className="manifest-grid px-5 py-20 text-center md:py-28">
        <h1 className="mx-auto max-w-4xl text-balance text-5xl font-medium tracking-tight md:text-7xl">
          Every paper shipment in sight.
        </h1>
        <p className="mx-auto mb-8 mt-6 max-w-xl text-pretty text-lg leading-relaxed text-muted-foreground">
          Follow Dunder Mifflin’s deliveries between branches. See what’s moving, what’s delayed, and when it will arrive.
        </p>
        <div className="flex flex-wrap justify-center gap-2">
          <Launch />
          <a className="pilot-secondary" href="#preview">Explore preview</a>
        </div>
      </section>
      <div id="preview" className="border-y bg-sidebar px-4 py-8 sm:px-8 md:py-12">
        <div className="mx-auto max-w-6xl motion-safe:animate-in motion-safe:slide-in-from-bottom-2 motion-safe:duration-500">
          <ProductPreview />
        </div>
      </div>
      <section id="features" aria-label="Features" className="mx-auto grid max-w-6xl gap-8 px-5 py-14 md:grid-cols-3">
        {features.map(({ icon: Icon, title, body }) => (
          <article key={title} className="border-t pt-5">
            <Icon size={20} aria-hidden />
            <h2 className="mb-2 mt-4 font-semibold">{title}</h2>
            <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">{body}</p>
          </article>
        ))}
      </section>
    </main>
  );
}
