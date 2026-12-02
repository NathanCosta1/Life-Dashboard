import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./quotes.css";

export const metadata: Metadata = {
  title: "Quotes | MISC | Life Dashboard",
  description: "A random wheel for revisiting saved quotes and their source notes.",
};

export default function QuotesLayout({ children }: { children: ReactNode }) {
  return children;
}
