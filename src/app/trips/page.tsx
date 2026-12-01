import { loadTripsLibrary } from "@/lib/trips/data";
import { TripsDashboard } from "@/components/trips/trips-dashboard";

export default async function TripsPage() {
  const data = await loadTripsLibrary();
  return <TripsDashboard data={data} />;
}
