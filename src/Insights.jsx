import React from "react";
import "./insights.css";

const colors = {
  Requested: "#da922a",
  "Under review": "#ac6f46",
  "Awaiting confirmation": "#9866b8",
  "Awaiting payment": "#b65527",
  "Awaiting approval": "#647a23",
  Confirmed: "#3979c2",
  Scheduled: "#525bb4",
  "In progress": "#21a99f",
  Completed: "#007568",
  Declined: "#c45558",
  Cancelled: "#82929e",
};
const clientColors = {
  ...colors,
  Completed: "#103b81",
  "In progress": "#2193d4",
  "Awaiting approval": "#5367bb",
};
const month = new Intl.DateTimeFormat("en-GB", {
  month: "short",
  year: "numeric",
  timeZone: "Africa/Kigali",
});

function Progress({ label, value, total, money = false }) {
  const percent = total ? Math.round((value / total) * 100) : 0;
  return (
    <div className="care-progress">
      <div>
        <strong>{label}</strong>
        <b>{total ? percent + "%" : "—"}</b>
      </div>
      <progress aria-label={label} value={value} max={total || 1} />
      <small>
        {total
          ? value.toLocaleString("en-GB") +
            " of " +
            total.toLocaleString("en-GB") +
            (money ? " RWF" : " bookings")
          : money
            ? "No confirmed charges yet"
            : "No bookings yet"}
      </small>
    </div>
  );
}

export default function Insights({ visits, payments, owner, go }) {
  const palette = owner ? colors : clientColors;
  const now = new Date();
  const [currentMonth, year] = now
    .toLocaleDateString("en-GB", {
      month: "2-digit",
      year: "numeric",
      timeZone: "Africa/Kigali",
    })
    .split("/")
    .map(Number);
  const current = currentMonth - 1;
  const months = Array.from({ length: 6 }, (_, i) =>
    month.format(Date.UTC(year, current + i - 5, 1)),
  );
  const counts = new Map(months.map((m) => [m, 0]));
  const statuses = new Map();
  for (const v of visits) {
    const key = month.format(new Date(v.created));
    if (counts.has(key)) counts.set(key, counts.get(key) + 1);
    statuses.set(v.status, (statuses.get(v.status) || 0) + 1);
  }
  const max = Math.max(1, ...counts.values());
  let offset = 0;
  const slices = Array.from(statuses, ([name, count]) => {
    const start = offset;
    offset += (count / visits.length) * 100;
    return (palette[name] || "#637780") + " " + start + "% " + offset + "%";
  });
  return (
    <section
      className="care-insights"
      aria-label={owner ? "All bookings overview" : "My bookings overview"}
    >
      <article>
        <h3>{owner ? "Booking volume" : "My booking activity"}</h3>
        <small>Requests by month · Last six months</small>
        <div className="care-bars">
          {Array.from(counts, ([key, n]) => (
            <div key={key} title={key}>
              <div>
                <b>{n}</b>
                <i style={{ height: (n / max) * 76 + "%" }} />
              </div>
              {key.split(" ")[0]}
            </div>
          ))}
        </div>
      </article>
      <article>
        <h3>Booking status</h3>
        <small>All time · Select a status to view bookings</small>
        <div className="care-breakdown">
          <div
            className="care-ring"
            style={{
              background: slices.length
                ? "conic-gradient(" + slices.join(",") + ")"
                : "var(--line)",
            }}
          >
            <div>
              <strong>{visits.length}</strong>Total
            </div>
          </div>
          <div>
            {Array.from(statuses, ([name, count]) => (
              <button
                type="button"
                key={name}
                onClick={() => go("Bookings", name)}
              >
                <i style={{ background: palette[name] || "#637780" }} />
                {name}
                <b>{count}</b>
              </button>
            ))}
            {!visits.length && <small>No bookings yet</small>}
          </div>
        </div>
      </article>
      <article>
        <Progress
          label={owner ? "Completed bookings" : "My completed bookings"}
          value={statuses.get("Completed") || 0}
          total={visits.length}
        />
        <Progress
          label={owner ? "Payments collected" : "My payments"}
          value={payments.reduce((s, v) => s + Number(v.paid), 0)}
          total={payments.reduce((s, v) => s + Number(v.quote), 0)}
          money
        />
      </article>
    </section>
  );
}
