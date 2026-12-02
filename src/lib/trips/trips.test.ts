import { describe, expect, it } from "vitest";
import { parseVacationTab } from "@/lib/finance/vacations";
import { parseTripsDocument } from "./parser";

describe("parseTripsDocument", () => {
  it("uses section years, parses short dates, and joins finance rows by normalized names", () => {
    const marcy = parseVacationTab([
      ["5/21/24 - 5/25/24 Mt Marcy"],
      ["Expense", "Price"],
      ["Lodging", "100"],
      [],
      ["Grand total", "100"],
    ], "Mt Marcy").data[0];
    const westVirginia = parseVacationTab([
      ["8/5/26 - 8/6/26 West Virginia hike"],
      ["Expense", "Price"],
      ["Lodging", "50"],
      [],
      ["Grand total", "50"],
    ], "WVA Hike").data[0];

    const result = parseTripsDocument("ALL Vacations", [
      { style: "HEADING_1", text: "2024" },
      { style: "HEADING_2", text: "Mount Marcy + Lake George" },
      { style: "NORMAL_TEXT", text: "Dates: 5/21/24 - 5/25/24 (4 nights)" },
      { style: "HEADING_1", text: "2026" },
      { style: "HEADING_2", text: "West Virginia Hiking" },
      { style: "NORMAL_TEXT", text: "Dates: 8/5/2026 - 8/6/2026 (1 night)" },
    ], [marcy, westVirginia]);

    expect(result.trips[0]).toMatchObject({
      title: "West Virginia Hiking",
      year: 2026,
      durationDays: 2,
      total: 50,
    });
    expect(result.trips[1]).toMatchObject({
      title: "Mount Marcy + Lake George",
      year: 2024,
      durationDays: 5,
      total: 100,
    });
  });

  it("uses stated title duration and heading year when dates are absent", () => {
    const result = parseTripsDocument("ALL Vacations", [
      { style: "HEADING_1", text: "2018" },
      { style: "HEADING_2", text: "Royal Caribbean Anthem of the Seas (7 Days)" },
    ], []);

    expect(result.trips[0]).toMatchObject({ year: 2018, durationDays: 7 });
  });
});
