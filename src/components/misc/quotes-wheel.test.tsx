import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { QuotesWheel } from "./quotes-wheel";

describe("QuotesWheel", () => {
  it("exposes the wheel center as the only spin control", () => {
    const html = renderToStaticMarkup(
      <QuotesWheel
        quotes={[{
          id: "quote-2",
          text: "A saved line.",
          foundWhere: "",
          explanation: "",
          notes: "",
          sourceRowNumber: 2,
        }]}
        issues={[]}
      />,
    );

    expect(html).toMatch(/<button[^>]*data-testid="quotes-wheel-center"[^>]*aria-label="Spin the quote wheel"/);
    expect(html.match(/<button/g)).toHaveLength(1);
    expect(html).toContain("Tap the center of the dial to draw one saved quote.");
    expect(html).not.toContain("Spin for a quote");
  });
});
