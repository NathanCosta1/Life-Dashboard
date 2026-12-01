import type { ReactNode } from "react";
import "./maddy.css";

export default function MaddyLayout({ children }: { children: ReactNode }) {
  return <div className="maddy-theme min-h-screen">{children}</div>;
}
