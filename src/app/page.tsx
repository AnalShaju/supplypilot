import Link from "next/link";
import {ArrowRight,Route,Package,ChartNoAxesCombined} from "lucide-react";
import {ProductPreview} from "@/components/landing/product-preview";
import {Wordmark} from "@/components/layout/wordmark";
export const metadata={title:"SupplyPilot | Shipment tracking",description:"Track Dunder Mifflin paper shipments from dispatch to delivery."};
const features=[{icon:Route,title:"Real-time tracking",body:"Follow each load between branches as its location and arrival time change."},{icon:Package,title:"Shipment visibility",body:"See the cargo, route and dispatch history for every shipment."},{icon:ChartNoAxesCombined,title:"Analytics",body:"Compare dispatches, deliveries and delays across the branch network."}];
export default function Home(){
 return <main className="landing"><header className="landing-nav"><nav><Wordmark/><a className="features-link" href="#features">Features</a><Link className="pilot-action" href="/dashboard">Launch Dashboard <ArrowRight size={15}/></Link></nav></header>
 <section className="manifest-grid landing-hero"><h1>Every shipment in sight.</h1><p>Track Dunder Mifflin’s paper shipments, spot delays, and follow every delivery from dispatch to destination.</p><div><Link className="pilot-action" href="/dashboard">Launch Dashboard <ArrowRight size={16}/></Link><a className="pilot-secondary" href="#preview">Explore preview</a></div></section>
 <ProductPreview/><section id="features" className="mx-auto grid max-w-6xl gap-8 px-6 py-16 md:grid-cols-3">{features.map(({title,body,icon:Icon})=><article key={title} className="border-t pt-5"><Icon size={21}/><h2 className="mb-2 mt-4 font-semibold">{title}</h2><p className="text-sm leading-relaxed text-muted-foreground">{body}</p></article>)}</section></main>
}