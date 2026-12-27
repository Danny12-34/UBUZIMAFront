import { LayoutPicker, usePortalLayout } from "./OwnerLayouts";
import { Reviews, PortalSummary, Reports, ActivityLog } from "./OwnerViews";
import { nextStep } from "./bookingSteps";
import Insights from "./Insights";
import Patients from "./Patients";
import SettingsPage from "./SettingsPage";
import { VisitTable, Accounts } from "./Tables";
import React, { useState } from "react";
import {
  LayoutDashboard,
  CalendarPlus,
  ClipboardList,
  Users,
  HeartPulse,
  CalendarDays,
  Wallet,
  Star,
  Bell,
  Settings,
  ChartColumn,
  Phone,
  LogOut,
  RefreshCw,
  Menu,
} from "lucide-react";
import { Booking, F, submit, ref } from "./Forms";
import Visit from "./Visit";
import "./portal.css";
import "./owner.css";
import "./ownerLayouts.css";
const tabs = {
  Dashboard: LayoutDashboard,
  "New booking": CalendarPlus,
  Bookings: ClipboardList,
  Patients: HeartPulse,
  Accounts: Users,

  Payments: Wallet,
  Feedback: Star,
  Reports: ChartColumn,
  Notifications: Bell,
  Settings,
};
export default function Portal({
  download,
  data,
  auth,
  demo,
  initialService,
  busy,
  error,
  logout,
  home,
  refresh,
  save,
}) {
  const { me, visits, clients, company, services } = data,
    owner = me.role === "owner";
  const [layout, chooseLayout] = usePortalLayout(me.id, me.role);
  const [tab, set] = useState(
      data.linked || data.submitted
        ? "Bookings"
        : !owner && data.startBooking
          ? "New booking"
          : owner
            ? "Dashboard"
            : "Bookings",
    ),
    [menu, toggle] = useState(false),
    [filter, select] = useState(""),
    [search, find] = useState(""),
    [initial, seed] = useState({}),
    [message, notify] = useState(
      data.linked
        ? "Booking linked to your account."
        : data.submitted
          ? "Request submitted for a quote - " +
            ref({ ...data.submitted, created: new Date() })
          : "",
    );
  const updated = visits.find((v) => v.id === message?.bookingId);
  const go = (t, f = "") => {
    set(t);
    select(f);
    find("");
    toggle(false);
    notify("");
    seed({});
    window.scrollTo(0, 0);
  };
  const book = (v) => {
    go("New booking");
    seed(v);
  };
  const write = (path, b, done) =>
    save(path, b, (r) => {
      if (path === "action" || path === "payment") {
        notify({
          bookingId: b.id,
          result:
            path === "payment"
              ? b.refund
                ? "Refund recorded"
                : "Payment recorded"
              : {
                  Quote: "Quotation saved",
                  Accept: "Quotation accepted",
                  Revise: "Changes requested",
                  Decline: "Request declined",
                  Approve: "Booking approved",
                  Start: "Care started",
                  Complete: "Care completed",
                  Feedback: "Feedback received",
                  Cancel: "Booking cancelled",
                }[b.action] || "Booking updated",
        });
        window.scrollTo(0, 0);
      } else notify("Changes saved");
      done?.(r);
    });

  const groups = {
    Payments: visits.filter(
      (v) =>
        v.quote != null &&
        ![
          "Cancelled",
          "Declined",
          "Under review",
          "Awaiting confirmation",
        ].includes(v.status),
    ),
    Feedback: visits.filter((v) => v.status === "Completed"),

    Bookings: visits,
    Dashboard: visits.filter(
      (v) => !["Completed", "Cancelled", "Declined"].includes(v.status),
    ),
  };
  const visible = groups[tab];
  const list = visible?.filter(
    (v) =>
      (!filter || v.status === filter) &&
      [v.patient, v.service, ref(v)]
        .join(" ")
        .toLowerCase()
        .includes(search.toLowerCase()),
  );
  const events = visits
    .flatMap((v) => (v.history || []).map((h) => ({ ...h, v })))
    .sort((a, b) => Date.parse(b.changed) - Date.parse(a.changed));
  const form = (path, fields, values = {}) => (
    <form
      onSubmit={submit((b) =>
        write(path, {
          ...b,
          id: values.id,
          active: b.active === "on",
          ...(path === "service" ? { name: values.name } : {}),
        }),
      )}
    >
      {fields.map(([n, label, type]) => (
        <F key={n} n={n} label={label} type={type} value={values[n]} />
      ))}
      <button>Save changes</button>
    </form>
  );
  return (
    <main
      className="portal admin care careWorkspace"
      data-role={me.role}
      data-layout={layout}
      data-page={tab}
    >
      <aside className={menu ? "shown" : ""}>
        <button className="brand" onClick={home}>
          <img src="/logo.png" alt="UbuzimaCare home" />
        </button>
        <button
          className="menu"
          onClick={() => toggle(!menu)}
          aria-expanded={menu}
        >
          <Menu /> Menu
        </button>
        <div className="ownerLabel">{owner ? "Workspace" : "My care"}</div>
        <div className="links">
          {Object.entries(tabs).map(([t, Icon]) =>
            (owner && t === "New booking") ||
            (!owner && ["Accounts", "Reports"].includes(t)) ? null : (
              <button key={t} onClick={() => go(t)} aria-pressed={tab === t}>
                <Icon />
                {t}
              </button>
            ),
          )}
        </div>
        <div className="bottom">
          <button onClick={logout}>
            <LogOut />
            Sign out
          </button>
        </div>
      </aside>
      <div className="workspace">
        <header className="row">
          <h1>
            <small>{owner ? "Owner portal" : "Client portal"}</small>
            {tab === "Dashboard"
              ? (owner ? "Owner" : "Client") + " dashboard"
              : tab}
          </h1>
          <LayoutPicker layout={layout} select={chooseLayout} />
          <button className="plain" onClick={refresh} aria-label="Refresh">
            <RefreshCw />
          </button>
          <button
            className="plain"
            onClick={() => go("Notifications")}
            aria-label="View notifications"
          >
            <Bell />
          </button>
          <button className="identity plain" onClick={() => go("Settings")}>
            <i>{me.name[0]}</i>
            <div className="accountInfo">
              {me.name}{" "}
              <span className="accountRole">{owner ? "Owner" : "Client"}</span>
              <span className="accountEmail">{me.email}</span>
            </div>
          </button>
        </header>
        <div className="desk">
          {demo && <span>Local demo · Fictional data only</span>}
          {error && <div role="alert">{error}</div>}
          {message &&
            !error &&
            (updated ? (
              <div role="status" className="bookingGuide">
                <strong>
                  {message.result} &middot; {ref(updated)} &middot;{" "}
                  {updated.status}
                </strong>
                <div>{nextStep(updated, owner)}</div>
                <button
                  className="plain"
                  onClick={() => {
                    go(
                      updated.status === "Awaiting payment"
                        ? "Payments"
                        : "Bookings",
                    );
                    find(ref(updated));
                  }}
                >
                  Find this booking in{" "}
                  {updated.status === "Awaiting payment"
                    ? "Payments"
                    : "Bookings"}
                </button>
              </div>
            ) : (
              <div role="status">
                {typeof message === "string" ? message : message.result}
              </div>
            ))}
          <fieldset disabled={busy} key={tab}>
            {!owner && tab === "Bookings" && (
              <div className="clientIntro">
                <div>
                  <h2>My bookings</h2>
                  <p>
                    Review quotes, track payments and check your care history.
                  </p>
                </div>
                <button onClick={() => go("New booking")}>
                  <CalendarPlus />
                  Request home care
                </button>
              </div>
            )}
            {tab !== "Dashboard" && (
              <PortalSummary
                owner={owner}
                tab={tab}
                visits={visits}
                payments={groups.Payments}
                go={go}
              />
            )}
            {tab === "Dashboard" && (
              <>
                <div className="portalOverview">
                  <div className="welcome">
                    <div>
                      <div className="stamp">
                        <CalendarDays />
                        {new Date().toLocaleDateString("en-GB", {
                          dateStyle: "full",
                          timeZone: "Africa/Kigali",
                        })}
                      </div>
                      <h2>Welcome back, {me.name.split(" ")[0]}!</h2>
                      {owner ? (
                        <button onClick={() => go("Bookings", "Requested")}>
                          <ClipboardList />
                          Review requests
                        </button>
                      ) : (
                        <button onClick={() => go("New booking")}>
                          <CalendarPlus />
                          Request home care
                        </button>
                      )}
                    </div>
                  </div>
                  <PortalSummary
                    owner={owner}
                    tab={tab}
                    visits={visits}
                    payments={groups.Payments}
                    go={go}
                  />
                </div>
                <Insights
                  visits={visits}
                  payments={groups.Payments}
                  owner={owner}
                  go={go}
                />
                <h2>Active bookings</h2>
              </>
            )}
            {!owner && tab === "New booking" && (
              <Booking
                {...{ data, save: write, initial, initialService }}
                done={(r) => {
                  go("Bookings");
                  notify({ bookingId: r.id, result: "Request submitted" });
                }}
              />
            )}
            {tab === "Feedback" && (
              <Reviews
                rows={groups.Feedback}
                onFeedback={
                  owner
                    ? undefined
                    : (v, values) =>
                        write("action", {
                          id: v.id,
                          action: "Feedback",
                          ...values,
                        })
                }
                onFollowUp={owner ? undefined : book}
                open={(v) => {
                  go("Bookings");
                  find(ref(v));
                }}
              />
            )}
            {visible && tab !== "Feedback" && (
              <>
                <div className="pair bookingFilters">
                  <F
                    n="search"
                    key={tab + (message?.bookingId || "")}
                    label="Find a booking"
                    type="search"
                    optional
                    placeholder="Patient, service or reference"
                    value={search}
                    onChange={(e) => find(e.target.value)}
                  />
                  <label>
                    Booking status
                    <select
                      value={filter}
                      onChange={(e) => select(e.target.value)}
                    >
                      <option value="">All statuses</option>
                      {[
                        ...new Set([
                          ...visible.map((v) => v.status),
                          ...(filter ? [filter] : []),
                        ]),
                      ].map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                    </select>
                  </label>
                </div>
                {!list.length && (
                  <div className="box empty">No matching bookings</div>
                )}
                {!!list.length && (
                  <VisitTable
                    filters={[tab, search, filter]}
                    data={data}
                    payments={tab === "Payments"}
                    save={write}
                    rows={list}
                    render={(v) => (
                      <Visit
                        key={v.id + v.status + v.paid}
                        {...{ v, download, data, book }}
                        save={write}
                      />
                    )}
                  />
                )}
              </>
            )}
            {tab === "Patients" && (
              <Patients data={data} save={write} book={book} />
            )}
            {owner && tab === "Accounts" && (
              <Accounts auth={auth} data={data} write={write} />
            )}
            {owner && tab === "Reports" && (
              <Reports visits={visits} services={services} />
            )}
            {tab === "Notifications" && (
              <ActivityLog
                events={events}
                open={(v) => {
                  go("Bookings");
                  find(ref(v));
                }}
              />
            )}
            {tab === "Settings" && (
              <SettingsPage {...{ auth, data, form, write }} />
            )}
          </fieldset>
          {!owner && (
            <a className="clientContact" href={"tel:" + company.phone}>
              <Phone />
              Contact UbuzimaCare · {company.phone}
            </a>
          )}
        </div>
      </div>
    </main>
  );
}
