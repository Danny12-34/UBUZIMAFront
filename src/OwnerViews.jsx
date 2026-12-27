import { usePagination } from "./Pagination";
import React, { useState } from "react";
import {
  Download,
  ArrowUpRight,
  ArrowRight,
  BadgeCheck,
  Clock3,
  ClipboardList,
  Wallet,
  CircleDollarSign,
  Star,
  HeartPulse,
  Users,
  Activity,
  Bell,
  CheckCheck,
  FileText,
  MessageSquare,
} from "lucide-react";
import { cash, fmt, ref, FeedbackForm } from "./Forms";

const count = (rows, status) => rows.filter((v) => v.status === status).length;
const paid = (rows) => rows.reduce((n, v) => n + Number(v.paid), 0);
const due = (rows) =>
  rows.reduce((n, v) => n + Math.max(0, v.quote - v.paid), 0);

function Stats({ items }) {
  return (
    <div className="portalStats">
      {items.map(([Icon, label, value, action]) => {
        const Item = action ? "button" : "div";
        return (
          <Item key={label} onClick={action}>
            <i>
              <Icon />
            </i>
            <div>
              <span>{label}</span>
              <strong>{value}</strong>
            </div>
            {action && <ArrowUpRight />}
          </Item>
        );
      })}
    </div>
  );
}

export function PortalSummary({ owner, tab, visits, payments, go }) {
  const completed = visits.filter((v) => v.status === "Completed");
  const rated = completed.filter((v) => v.rating);
  const average = rated.length
    ? (rated.reduce((n, v) => n + Number(v.rating), 0) / rated.length).toFixed(
        1,
      ) + " / 5"
    : "No ratings";
  if (tab === "Dashboard" || tab === "Bookings") {
    const items = owner
      ? [
          [ClipboardList, "New requests", "Requested"],
          [Wallet, "Awaiting payment", "Awaiting payment"],
          [BadgeCheck, "Ready to approve", "Awaiting approval"],
          [Activity, "Care in progress", "In progress"],
        ]
      : [
          [ClipboardList, "Quotes to review", "Awaiting confirmation"],
          [Wallet, "Awaiting payment", "Awaiting payment"],
          [BadgeCheck, "Confirmed visits", "Confirmed"],
          [CheckCheck, "Completed care", "Completed"],
        ];
    return (
      <Stats
        items={items.map(([icon, label, status]) => [
          icon,
          label,
          count(visits, status),
          () => go("Bookings", status),
        ])}
      />
    );
  }
  if (tab === "Payments")
    return (
      <Stats
        items={[
          [
            Wallet,
            owner ? "Net payments" : "My payments",
            cash(paid(payments)),
          ],
          [CircleDollarSign, "Outstanding", cash(due(payments))],
          [
            CheckCheck,
            "Fully paid",
            payments.filter((v) => v.quote > 0 && v.paid === v.quote).length,
          ],
        ]}
      />
    );
  if (tab === "Feedback")
    return (
      <Stats
        items={[
          [Star, "Average rating", average],
          [
            MessageSquare,
            owner ? "Reviews received" : "Reviews sent",
            rated.length,
          ],
          [Clock3, "Awaiting feedback", completed.length - rated.length],
        ]}
      />
    );
  return null;
}

export function Reports({ visits, services }) {
  const [exporting, setExporting] = useState(false);
  const [reportError, setReportError] = useState("");
  const [period, setPeriod] = useState("all");
  const rows = visits.filter(
    (v) =>
      period === "all" ||
      Date.now() - Date.parse(v.created) < Number(period) * 86400000,
  );
  const totals = services
    .map((s) => {
      const group = rows.filter((v) => v.service === s.name);
      return {
        name: s.name,
        total: group.length,
        completed: count(group, "Completed"),
        income: paid(group),
      };
    })
    .sort((a, b) => b.total - a.total);
  async function download() {
    setReportError("");
    setExporting(true);
    try {
      const { downloadReport } = await import("./reportPdf");
      await downloadReport({
        period,
        totals,
        clients: new Set(rows.map((v) => v.family).filter(Boolean)).size,
        statuses: rows.reduce((counts, v) => {
          counts[v.status] = (counts[v.status] || 0) + 1;
          return counts;
        }, {}),
      });
    } catch {
      setReportError(
        "The PDF could not be created. Refresh the page and try again.",
      );
    } finally {
      setExporting(false);
    }
  }
  const pager = usePagination(totals, "Services", [period]);
  const peak = Math.max(1, ...totals.map((t) => t.total));
  return (
    <>
      <div className="ownerHeading">
        <div>
          <h2>Service performance</h2>
          <p>Bookings grouped by request date</p>
        </div>
        <div className="reportActions">
          <select
            disabled={exporting}
            aria-label="Report period"
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
          >
            <option value="all">All time</option>
            <option value="30">Last 30 days</option>
            <option value="90">Last 90 days</option>
            <option value="365">Last 365 days</option>
          </select>
          <button type="button" disabled={exporting} onClick={download}>
            <Download />
            {exporting ? "Preparing PDF..." : "Download PDF"}
          </button>
        </div>
      </div>
      {reportError && <div role="alert">{reportError}</div>}
      <Stats
        items={[
          [CircleDollarSign, "Net payments", cash(paid(rows))],
          [ClipboardList, "Bookings", rows.length],
          [HeartPulse, "Completed", count(rows, "Completed")],
          [
            Users,
            "Linked clients",
            new Set(rows.map((v) => v.family).filter(Boolean)).size,
          ],
        ]}
      />
      <div ref={pager.top} className="serviceReport">
        <div className="reportLine">
          <strong>Service</strong>
          <strong>Requests</strong>
          <strong>Completed</strong>
          <strong>Net payments</strong>
        </div>
        {pager.items.map((t) => (
          <div className="reportLine" key={t.name}>
            <strong>{t.name}</strong>
            <div>
              <span>Requests</span>
              <div className="reportTrack">
                <div style={{ width: (t.total / peak) * 100 + "%" }} />
              </div>
              {t.total}
            </div>
            <div>
              <span>Completed</span>
              {t.completed}
            </div>
            <div>
              <span>Net payments</span>
              {cash(t.income)}
            </div>
          </div>
        ))}
        {pager.controls}
      </div>
    </>
  );
}

export function ActivityLog({ events, open }) {
  const [filter, setFilter] = useState("All updates");
  const categories = ["All updates", "Payments", "Care", "Bookings"];
  const category = (s) =>
    /payment|refund/i.test(s)
      ? "Payments"
      : /progress|completed|feedback/i.test(s)
        ? "Care"
        : "Bookings";
  const entries = events.filter(
    (e) => filter === categories[0] || category(e.status) === filter,
  );
  const pager = usePagination(entries, "Notifications", [filter]);
  return (
    <div ref={pager.top} className="activityLog">
      <div className="activityFilters">
        {categories.map((c) => (
          <button
            key={c}
            aria-pressed={filter === c}
            onClick={() => setFilter(c)}
          >
            {c}
          </button>
        ))}
      </div>
      {!entries.length && (
        <div className="ownerEmpty">
          <Bell />
          No updates in this category
        </div>
      )}
      {pager.items.map(({ v, changed, status }, i) => {
        const Icon =
          category(status) === "Care"
            ? HeartPulse
            : category(status) === "Payments"
              ? Wallet
              : FileText;
        return (
          <button className="activityEntry" key={i} onClick={() => open(v)}>
            <i>
              <Icon />
            </i>
            <div>
              <strong>{status}</strong>
              <span>
                {v.patient} &middot; {ref(v)}
              </span>
            </div>
            <time>{fmt(changed)}</time>
            <ArrowRight />
          </button>
        );
      })}
      {pager.controls}
    </div>
  );
}

export function Reviews({ rows, open, onFeedback, onFollowUp }) {
  const [rating, setRating] = useState("");
  const [term, setTerm] = useState("");
  const matches = rows.filter(
    (v) =>
      (!rating || Number(rating) === Number(v.rating || 0)) &&
      [v.patient, v.service, ref(v), v.feedback]
        .join(" ")
        .toLowerCase()
        .includes(term.trim().toLowerCase()),
  );
  const pager = usePagination(matches, "Reviews", [rating, term]);
  return (
    <>
      <div className="bookingFilters">
        <label>
          Find feedback
          <input
            type="search"
            placeholder="Patient, service or comment"
            value={term}
            onChange={(e) => setTerm(e.target.value)}
          />
        </label>
        <label>
          Rating
          <select value={rating} onChange={(e) => setRating(e.target.value)}>
            <option value="">All ratings</option>
            {[5, 4, 3, 2, 1].map((n) => (
              <option key={n} value={n}>
                {n} out of 5
              </option>
            ))}
            <option value="0">Awaiting feedback</option>
          </select>
        </label>
      </div>
      <div ref={pager.top} className="reviewGrid">
        {pager.items.map((v) => (
          <div className="reviewCard" key={v.id}>
            <div className="row">
              <strong>{v.patient}</strong>
              {v.rating ? (
                <div
                  className="reviewStars"
                  aria-label={v.rating + " out of 5"}
                >
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Star
                      key={n}
                      aria-hidden="true"
                      fill={n <= v.rating ? "currentColor" : "none"}
                    />
                  ))}
                </div>
              ) : (
                <span>Awaiting feedback</span>
              )}
            </div>
            <span>{v.service}</span>
            {v.feedback && <p>{v.feedback}</p>}
            {!v.rating && onFeedback && (
              <details>
                <summary>Leave feedback</summary>
                <FeedbackForm send={(values) => onFeedback(v, values)} />
              </details>
            )}
            {onFollowUp && (
              <button type="button" onClick={() => onFollowUp(v)}>
                Request follow-up
              </button>
            )}
            <button className="plain" onClick={() => open(v)}>
              {ref(v)} <ArrowRight />
            </button>
          </div>
        ))}
      </div>
      {pager.controls}
      {!matches.length && <div className="box empty">No matching reviews</div>}
    </>
  );
}
