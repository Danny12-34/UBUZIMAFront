import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

const color = (hex) =>
  rgb(...hex.match(/../g).map((pair) => parseInt(pair, 16) / 255));
const ink = "102C53",
  blue = "185BCD",
  sky = "98D9FF",
  muted = "526983",
  line = "DAE6F5",
  white = "FFFFFF",
  light = "F0F6FF";
const num = (n) => Number(n).toLocaleString("en-US");
const zone = "Africa/Kigali";
const w = 595,
  h = 842;
export async function createReport(
  { period, totals, clients, statuses },
  now = new Date(),
) {
  const doc = await PDFDocument.create();
  doc.setTitle("UbuzimaCare | Service performance");
  doc.setAuthor("UbuzimaCare");
  const regular = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const date = now.toLocaleDateString("en-GB", {
    timeZone: zone,
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  const clock = now.toLocaleTimeString("en-GB", {
    timeZone: zone,
    hour: "2-digit",
    minute: "2-digit",
  });
  const span = period === "all" ? "All time" : "Last " + period + " days";
  const sum = (k) => totals.reduce((n, t) => n + t[k], 0);
  const bookings = sum("total"),
    completed = sum("completed"),
    income = sum("income");
  const peak = Math.max(1, ...totals.map((t) => t.total));
  const groups = [
    ["Under review", ["Requested", "Under review"], "4A91EC"],
    [
      "Awaiting client",
      ["Awaiting confirmation", "Awaiting payment"],
      "DC8B20",
    ],
    ["For approval", ["Awaiting approval"], "8265C4"],
    ["Confirmed / active", ["Scheduled", "Confirmed", "In progress"], "21A5BC"],
    ["Completed", ["Completed"], "126265"],
    ["Closed early", ["Declined", "Cancelled"], "9CAABC"],
  ].map(([label, keys, tint]) => ({
    label,
    n: keys.reduce((v, k) => v + (statuses[k] || 0), 0),
    tint,
  }));
  const pageCount = Math.max(1, Math.ceil(totals.length / 10));
  for (let index = 0; index < pageCount; index++) {
    const page = doc.addPage([w, h]);
    const box = (x, y, width, height, fill) =>
      page.drawRectangle({
        x,
        y: h - y - height,
        width,
        height,
        color: color(fill),
      });
    const text = (
      value,
      x,
      y,
      size,
      fill = ink,
      heavy = false,
      right = false,
      max = 520,
    ) => {
      const font = heavy ? bold : regular;
      const str = String(value);
      size = Math.min(size, max / font.widthOfTextAtSize(str, 1));
      page.drawText(str, {
        x: right ? x - font.widthOfTextAtSize(str, size) : x,
        y: h - y,
        size,
        font,
        color: color(fill),
      });
    };
    box(0, 0, w, 132, ink);
    for (const [radius, tint] of [
      [208, "133C78"],
      [162, "184A99"],
      [114, "1A59B8"],
    ])
      page.drawCircle({ x: 568, y: h + 15, size: radius, color: color(tint) });
    box(36, 26, 21, 21, blue);
    box(40, 35, 13, 3, white);
    box(45, 30, 3, 13, white);
    text("UbuzimaCare", 65, 42, 15, white, true);
    text("OWNER REPORT     /     KIGALI", 559, 40, 9, white, true, true);
    text("Service performance", 36, 86, 28, white, true);
    text(span + "    /    By booking request date", 36, 110, 11, sky);
    text(date, 559, 84, 14, white, true, true);
    text(clock + "  CAT", 559, 102, 10, white, false, true);
    box(0, 132, w, 65, white);
    box(0, 132, w, 4, "6FCCF3");
    const cards = [
      ["NET PAYMENTS", num(income) + " RWF", 180],
      ["BOOKINGS", num(bookings), 103],
      ["COMPLETED", num(completed), 108],
      ["LINKED CLIENTS", num(clients), 108],
    ];
    let x = 36;
    for (const [label, value, width] of cards) {
      box(x, 156, width, 64, light);
      box(x, 156, width, 2, blue);
      text(label, x + 11, 178, 8, muted, true);
      text(value, x + 11, 204, 18, ink, true, false, width - 22);
      x += width + 8;
    }
    text("Booking status", 36, 251, 15, ink, true);
    text(
      bookings
        ? Math.round((100 * completed) / bookings) + "% completed"
        : "No bookings in this period",
      559,
      250,
      10,
      blue,
      true,
      true,
    );
    box(36, 265, 523, 10, light);
    x = 36;
    groups.forEach(({ label, n, tint }, i) => {
      if (n) {
        const width = (523 * n) / bookings;
        box(x, 265, width, 10, tint);
        x += width;
      }
      const left = 36 + (i % 3) * 180,
        top = 298 + Math.floor(i / 3) * 21;
      box(left, top - 7, 7, 7, tint);
      text(label, left + 13, top, 9, muted);
      text(num(n), left + 153, top, 10, ink, true, true);
    });
    text("Services", 36, 359, 15, ink, true);
    text("Amounts in Rwandan francs", 559, 358, 9, muted, false, true);
    box(36, 373, 523, 28, ink);
    text("SERVICE", 47, 391, 8, white, true);
    text("REQUESTS", 273, 391, 8, white, true);
    text("COMPLETED", 434, 391, 8, white, true, true);
    text("NET PAYMENTS", 548, 391, 8, white, true, true);
    const slice = totals.slice(index * 10, index * 10 + 10);
    slice.forEach((t, i) => {
      const y = 401 + 30 * i;
      if (i % 2 === 0) box(36, y, 523, 30, "F5F8FC");
      text(t.name, 47, y + 19, 10, ink, true, false, 210);
      box(273, y + 13, 59, 5, line);
      if (t.total) box(273, y + 13, (59 * t.total) / peak, 5, blue);
      text(num(t.total), 365, y + 19, 10, ink, true, true, 31);
      text(num(t.completed), 434, y + 19, 10, ink, false, true, 56);
      text(num(t.income), 548, y + 19, 10, ink, true, true, 104);
    });
    const y = 401 + 30 * slice.length;
    box(36, y, 523, 32, "DEECFF");
    text("All services", 47, y + 20, 10, blue, true);
    for (const [value, end] of [
      [bookings, 365],
      [completed, 434],
      [income, 548],
    ])
      text(
        num(value),
        end,
        y + 20,
        10,
        blue,
        true,
        true,
        end === 548 ? 104 : 60,
      );
    text(
      "Net payments include recorded payments less refunds for the selected bookings.",
      36,
      759,
      9,
      muted,
    );
    text(
      "Linked clients count unique accounts. Unlinked guest requests are included in booking totals.",
      36,
      774,
      9,
      muted,
    );
    box(36, 794, 523, 1, line);
    text("UBUZIMACARE     /     INTERNAL USE", 36, 815, 8, muted, true);
    text(
      "Page " + (index + 1) + " of " + pageCount,
      559,
      815,
      9,
      blue,
      true,
      true,
    );
  }
  return doc.save();
}
export async function downloadReport(data) {
  const now = new Date();
  const bytes = await createReport(data, now);
  const url = URL.createObjectURL(
    new Blob([bytes], { type: "application/pdf" }),
  );
  const link = document.createElement("a");
  link.href = url;
  const period = data.period === "all" ? "all-time" : data.period + "-days";
  link.download =
    "UbuzimaCare-" +
    period +
    "-" +
    now.toLocaleDateString("sv-SE", { timeZone: zone }) +
    ".pdf";
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
