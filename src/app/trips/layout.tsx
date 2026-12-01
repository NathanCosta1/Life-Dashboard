import type { ReactNode } from "react";
import "./trips.css";

export default function TripsLayout({ children }: { children: ReactNode }) {
  return <div className="trips-theme min-h-screen">{children}</div>;
}
