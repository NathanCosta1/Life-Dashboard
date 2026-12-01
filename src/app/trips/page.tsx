import { loadTripsLibrary } from "@/lib/trips/data";
import { TripsDashboard } from "@/components/trips/trips-dashboard";

export const dynamic = "force-dynamic";

export default async function TripsPage() {
  const data = await loadTripsLibrary();
  return <TripsDashboard data={data} />;
}
