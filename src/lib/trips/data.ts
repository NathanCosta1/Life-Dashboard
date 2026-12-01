import { loadGoogleDocument } from "@/lib/google-doc";
import { loadVacationData } from "@/lib/finance/vacations-data";

export async function loadTripsLibrary() {
  const docLoader = loadGoogleDocument("GOOGLE_DOC_ID_ALL_VACATIONS", "all-vacations-v1");
  const [doc, finances] = await Promise.all([docLoader(), loadVacationData()]);
  const trips: Array<{ id: string; title: string; dates: string | null; startDate: string | null; endDate: string | null; year: number | null; nights: number | null; place: string; notes: string[]; total: number | null; perPersonTotal: number | null; costPerDay: number | null; breakdown: Array<{ label: string; amount: number }>; photoUrl: string | null }> = [];
  let title: string | null = null;
  let dates: string | null = null;
  let notes: string[] = [];
  let nights: number | null = null;
  let photoUrl: string | null = null;
  const finish = () => {
    if (!title) return;
    const finance = finances.trips.find((trip) =>
      trip.name.toLowerCase().includes(title!.toLowerCase()) ||
      title!.toLowerCase().includes(trip.name.toLowerCase())
    );
    const total = finance?.total ?? null;
    let startDate: string | null = finance?.startDate ?? null;
    let endDate: string | null = finance?.endDate ?? null;
    let year = finance?.year ?? null;
    let duration = nights;
    if (dates) {
      const match = dates.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})\s*-\s*(\d{1,2})\/(\d{1,2})\/(\d{4})/);
      if (match) {
        const start = new Date(`${match[3]}-${match[1].padStart(2, "0")}-${match[2].padStart(2, "0")}`);
        const end = new Date(`${match[6]}-${match[4].padStart(2, "0")}-${match[5].padStart(2, "0")}`);
        startDate = `${match[3]}-${match[1].padStart(2, "0")}-${match[2].padStart(2, "0")}`;
        endDate = `${match[6]}-${match[4].padStart(2, "0")}-${match[5].padStart(2, "0")}`;
        year = Number(match[3]);
        duration = Math.max(0, Math.round((end.getTime() - start.getTime()) / 86_400_000));
      }
    }
    trips.push({
      id: `trip-${trips.length}-${title}`,
      title,
      dates,
      startDate,
      endDate,
      year,
      nights: duration,
      place: title,
      notes,
      total,
      perPersonTotal: finance?.perPersonTotal ?? null,
      costPerDay: total !== null && duration !== null ? total / Math.max(1, duration + 1) : null,
      breakdown: finance?.expenses.map((expense) => ({ label: expense.label, amount: expense.amount })) ?? [],
      photoUrl,
    });
  };
  for (const block of doc.blocks) {
    const text = block.text.trim();
    if (block.style === "HEADING_1" && /^\d{4}$/.test(text)) {
      finish();
      title = null;
      dates = null;
      notes = [];
      nights = null;
      photoUrl = null;
    } else if (block.style === "HEADING_2") {
      finish();
      title = text;
      dates = null;
      notes = [];
      nights = null;
      photoUrl = null;
    } else if (title && /^Dates?:/i.test(text)) {
      dates = text.replace(/^Dates?:\s*/i, "");
      const nightsMatch = dates.match(/(\d+)\s*nights?/i);
      nights = nightsMatch ? Number(nightsMatch[1]) : null;
    } else if (title) {
      const photo = text.match(/https?:\/\/photos\.app\.goo\.gl\/[^\s]+/i)?.[0];
      if (photo) photoUrl = photo;
      notes.push(text);
    }
  }
  finish();
  trips.sort((a, b) => (b.dates ?? "").localeCompare(a.dates ?? ""));
  return { title: doc.title, trips, issues: finances.issues };
}
