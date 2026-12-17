import { RestockRecommendations } from "@/components/restock/restock-recommendations";
import { ForecastChanges } from "@/components/restock/forecast-changes";

export default function RestockPage() {
  return (
    <>
      <header className="border-b pb-6">
        <h1 className="text-3xl font-medium tracking-tight sm:text-4xl">Restock</h1>
      </header>
      <RestockRecommendations />
      <ForecastChanges />
    </>
  );
}
