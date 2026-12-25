import React, { useState } from "react";
import {
  LayoutDashboard,
  ClipboardList,
  Users,
  CalendarDays,
  RefreshCw,
  LogOut,
  House,
  ChevronRight,
  ChevronLeft,
  Clock3,
  CalendarCheck,
  CircleCheck,
  ArrowRight,
  Search,
  CalendarPlus,
  X,
} from "lucide-react";
import "./admin.css";

const fmt = (t, o) =>
  new Date(t).toLocaleDateString("en-GB", { ...o, timeZone: "Africa/Kigali" });
const key = (t) => new Date(+new Date(t) + 7200000).toISOString().slice(0, 10);
const initials = (s) =>
  s
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((n) => n[0])
    .join("")
    .toUpperCase();
const tabs = ["Overview", "Visits", "Schedule", "Users"];
const statuses = [
  "Requested",
  "Scheduled",
  "In progress",
  "Completed",
  "Cancelled",
];
const icons = [LayoutDashboard, ClipboardList, CalendarDays, Users];
export default function Admin({
  data: { me, people, visits },
  demo,
  home,
  logout,
  refresh,
  busy,
  error,
  renderVisit,
  renderUser,
}) {
  const [tab, setTab] = useState(0),
    [status, setStatus] = useState("All"),
    [query, search] = useState(""),
    [selected, select] = useState(null);
  const today = key(Date.now());
  const [day, pick] = useState(today);
  const time = Date.parse(day + "T10:00Z");
  const monday = time - ((new Date(time).getUTCDay() + 6) % 7) * 86400000;
  const active = visits.find((v) => v.id === selected);
  function go(i, s = "All") {
    setTab(i);
    setStatus(s);
    search("");
    select(null);
    window.scrollTo(0, 0);
  }
  const includes = (...fields) =>
    fields.join(" ").toLowerCase().includes(query.toLowerCase().trim());
  const accounts = people.filter((p) => includes(p.name, p.email, p.role));
  const matches = visits.filter(
    (v) =>
      includes(v.patient, v.service, v.nurse) &&
      (status === "All" || v.status === status),
  );
  const scheduled = visits
    .filter((v) => v.scheduled && v.status !== "Cancelled")
    .sort((a, b) => Date.parse(a.scheduled) - Date.parse(b.scheduled));
  const list =
    tab === 2 ? scheduled.filter((v) => key(v.scheduled) === day) : matches;
  const stats = [
    ["Pending requests", Clock3, "Requested"],
    ["Scheduled visits", CalendarCheck, "Scheduled"],
    ["Completed visits", CircleCheck, "Completed"],
    ["Total users", Users],
  ];
  const calendar = (
    <div className="week">
      <div className="row">
        <button
          aria-label="Previous week"
          onClick={() => pick(key(time - 604800000))}
        >
          <ChevronLeft />
        </button>
        <button onClick={() => pick(today)}>Today</button>
        <button
          aria-label="Next week"
          onClick={() => pick(key(time + 604800000))}
        >
          <ChevronRight />
        </button>
      </div>
      <div>
        {Array.from({ length: 7 }, (_, i) => {
          const t = monday + i * 86400000,
            d = key(t);
          return (
            <button key={d} aria-pressed={day === d} onClick={() => pick(d)}>
              <span>{fmt(t, { weekday: "short" })}</span>
              {d.slice(-2)}
              <u
                className={
                  scheduled.some((v) => key(v.scheduled) === d) ? "dot" : ""
                }
              />
            </button>
          );
        })}
      </div>
    </div>
  );
  return (
    <main className="portal admin">
      <aside>
        <button className="brand" onClick={home} aria-label="UbuzimaCare home">
          <img src="/logo.png" alt="UbuzimaCare" />
        </button>
        <b>WORKSPACE</b>
        <div className="links">
          {tabs.map((label, i) => {
            const Icon = icons[i];
            return (
              <button
                key={label}
                aria-pressed={tab === i}
                onClick={() => go(i)}
              >
                <Icon />
                {label}
              </button>
            );
          })}
        </div>
        <div className="bottom">
          <button onClick={home}>
            <House />
            Home
          </button>
          <button onClick={logout} disabled={busy}>
            <LogOut />
            Sign out
          </button>
        </div>
      </aside>
      <div className="workspace">
        <header className="row">
          <h1>Administrator dashboard</h1>
          <button
            className="plain"
            disabled={busy}
            aria-label="Refresh"
            title="Refresh"
            onClick={refresh}
          >
            <RefreshCw />
          </button>
          <div className="identity">
            <i>{initials(me.name)}</i>
            <div>
              {me.name}
              <span>Administrator</span>
            </div>
          </div>
        </header>
        <div className="desk">
          {demo && <b>LOCAL DEMO</b>}
          {tab === 0 && (
            <>
              <div className="welcome">
                <div>
                  <div className="stamp">
                    <CalendarDays />
                    {fmt(Date.now(), {
                      weekday: "long",
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                    })}
                  </div>
                  <h2>Welcome back, {me.name.trim().split(/\s+/)[0]}!</h2>
                  <button onClick={() => go(1, "Requested")}>
                    Review requests <ArrowRight />
                  </button>
                </div>
              </div>
              <div className="metrics">
                {stats.map(([label, Icon, s]) => (
                  <button key={label} onClick={() => (s ? go(1, s) : go(3))}>
                    <i>
                      <Icon />
                    </i>
                    <div>
                      <span>{label}</span>
                      <strong>
                        {s
                          ? visits.filter((v) => v.status === s).length
                          : people.length}
                      </strong>
                    </div>
                  </button>
                ))}
              </div>
            </>
          )}
          {error && <div role="alert">{error}</div>}
          <fieldset disabled={busy}>
            {active ? (
              <div className="box">
                <button className="plain" onClick={() => select(null)}>
                  <ChevronLeft />
                  Back to {tabs[tab].toLowerCase()}
                </button>
                {renderVisit(active)}
              </div>
            ) : (
              <div className={tab === 0 ? "panels" : ""}>
                {(tab === 0 || tab === 2) && (
                  <div className="box">
                    <div className="row">
                      <h2>Visit schedule</h2>
                      <span>Kigali time</span>
                    </div>
                    {calendar}
                    <strong>
                      {fmt(time, {
                        weekday: "long",
                        month: "long",
                        day: "numeric",
                      })}
                    </strong>
                    {!(
                      tab === 2
                        ? list
                        : scheduled.filter((v) => key(v.scheduled) === day)
                    ).length && (
                      <div className="empty">
                        <i>
                          <CalendarPlus />
                        </i>
                        <strong>No visits scheduled</strong>
                        <span>
                          Choose another day or review pending requests.
                        </span>
                        <button
                          className="plain"
                          onClick={() => go(1, "Requested")}
                        >
                          View requests <ArrowRight />
                        </button>
                      </div>
                    )}
                    {scheduled
                      .filter((v) => key(v.scheduled) === day)
                      .map((v) => (
                        <button
                          key={v.id}
                          className="entry"
                          onClick={() => select(v.id)}
                        >
                          <time>
                            {new Date(v.scheduled).toLocaleTimeString("en-GB", {
                              hour: "2-digit",
                              minute: "2-digit",
                              timeZone: "Africa/Kigali",
                            })}
                          </time>
                          <div>
                            {v.patient}
                            <span>
                              {v.service} · {v.nurse}
                            </span>
                          </div>
                          <ChevronRight />
                        </button>
                      ))}
                  </div>
                )}
                {(tab === 0 || tab === 3) && (
                  <div className="box">
                    <div className="row">
                      <h2>
                        {tab === 0 ? "User accounts" : "Manage users and roles"}
                      </h2>
                      {tab === 0 && (
                        <button className="plain" onClick={() => go(3)}>
                          View all <ArrowRight />
                        </button>
                      )}
                    </div>
                    {tab === 0 ? (
                      <>
                        <span>
                          {people.filter((p) => p.verified).length} verified of{" "}
                          {people.length} accounts
                        </span>
                        {people.slice(0, 5).map((p) => (
                          <button
                            key={p.id}
                            className="entry"
                            onClick={() => {
                              go(3);
                              search(p.email || p.name);
                            }}
                          >
                            <i>{initials(p.name)}</i>
                            <div>
                              {p.name}
                              <span>{p.role}</span>
                            </div>
                            <ChevronRight />
                          </button>
                        ))}
                        <button className="manage" onClick={() => go(3)}>
                          <Users />
                          Manage users and roles
                        </button>
                      </>
                    ) : (
                      <>
                        <SearchBox
                          value={query}
                          change={search}
                          placeholder="Search by name, email or role"
                        />
                        {accounts.map(renderUser)}
                        {!accounts.length && <p>No matching accounts.</p>}
                        {demo && "Demo roles are fixed."}
                      </>
                    )}
                  </div>
                )}
                {tab === 1 && (
                  <div className="box">
                    <div className="row">
                      <h2>Visits</h2>
                      <select
                        aria-label="Filter visits"
                        value={status}
                        onChange={(e) => setStatus(e.target.value)}
                      >
                        {["All", ...statuses].map((x) => (
                          <option key={x}>{x}</option>
                        ))}
                      </select>
                    </div>
                    <SearchBox
                      value={query}
                      change={search}
                      placeholder="Search patients, services or clinicians"
                    />
                    {list.map((v) => (
                      <button
                        className="entry"
                        key={v.id}
                        onClick={() => select(v.id)}
                      >
                        <div>
                          {v.patient}
                          <span>
                            {v.service} ·{" "}
                            {fmt(v.scheduled || v.preferred, {
                              dateStyle: "medium",
                            })}
                          </span>
                        </div>
                        <time>{v.status}</time>
                        <ChevronRight />
                      </button>
                    ))}
                    {!list.length && <p>No matching visits.</p>}
                  </div>
                )}
              </div>
            )}
          </fieldset>
        </div>
      </div>
    </main>
  );
}
function SearchBox({ value, change, placeholder }) {
  return (
    <div className="lookup">
      <Search />
      <input
        type="search"
        aria-label={placeholder}
        placeholder={placeholder}
        value={value}
        onChange={(e) => change(e.target.value)}
      />
    </div>
  );
}
