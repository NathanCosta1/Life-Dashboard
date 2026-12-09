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
    expect(html).toContain("<strong>SPIN</strong>");
    expect(html).not.toContain("Tap the center of the dial");
    expect(html).not.toContain("Each saved row gets one equal slice");
    expect(html).not.toContain("Use the dial to draw");
    expect(html).not.toContain("PERSONAL COLLECTION");
  });
});
