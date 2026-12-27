import { usePagination } from "./Pagination";
import AccountEditor from "./AccountEditor";
import React, { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { F, submit, fmt, cash, ref } from "./Forms";
function Table({
  rows,
  filters,
  paginate,
  columns,
  cells,
  render,
  label,
  actions,
  decision,
}) {
  const pager = usePagination(rows, label, filters, paginate);
  const [open, set] = useState({});
  return (
    <div ref={pager.top} className={actions ? "ledger visitLedger" : "ledger"}>
      <table aria-label={label}>
        <thead>
          <tr>
            {[...columns, "Actions"].map((c) => (
              <th scope="col" key={c}>
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {pager.items.map((r) => {
            const show = open.id === r.id;
            const choose = (mode) =>
              set(show && open.mode === mode ? {} : { id: r.id, mode });
            return (
              <React.Fragment key={r.id}>
                <tr className={show ? "chosen" : ""}>
                  {cells(
                    r,
                    () => set(show && !open.mode ? {} : { id: r.id }),
                    show && !open.mode,
                  ).map((cell, i) => (
                    <td key={columns[i]} data-label={columns[i]}>
                      {cell}
                    </td>
                  ))}
                  <td>
                    {actions ? (
                      actions(r, choose, show)
                    ) : (
                      <button
                        aria-expanded={show}
                        onClick={() => set(show ? {} : { id: r.id })}
                      >
                        {show ? "Close" : "Manage"}
                        {show ? <ChevronUp /> : <ChevronDown />}
                      </button>
                    )}
                  </td>
                </tr>
                {show && (
                  <tr>
                    <td className="drawer" colSpan={columns.length + 1}>
                      {(open.mode && decision?.(r, open.mode, () => set({}))) ||
                        render(r)}
                    </td>
                  </tr>
                )}
              </React.Fragment>
            );
          })}
        </tbody>
      </table>
      {pager.controls}
    </div>
  );
}
export function VisitTable({ rows, render, data, save, payments, filters }) {
  const pending = (v) =>
    data.me.role === "owner" &&
    ["Requested", "Under review"].includes(v.status);

  return (
    <Table
      paginate
      filters={filters}
      label="Bookings"
      actions={(v, choose, show) =>
        !pending(v) ? (
          <button aria-expanded={show} onClick={() => choose(undefined)}>
            {show ? "Close" : "View details"}
          </button>
        ) : (
          <div className="decisions">
            <button disabled={!pending(v)} onClick={() => choose("Quote")}>
              Quote
            </button>
            <button disabled={!pending(v)} onClick={() => choose("Reject")}>
              Reject
            </button>
          </div>
        )
      }
      decision={(v, mode, close) =>
        pending(v) && (
          <article key={mode}>
            <h3>
              {mode} request &middot; {v.patient}
            </h3>
            <p>
              {v.service} &middot; {v.location}
              <br />
              {v.needs}
              <br />
              <span>{v.booking_email}</span>
              <a href={"tel:" + v.phone}>{v.phone}</a>
            </p>
            {v.pending_patient && (
              <p>
                {v.pending_patient.relationship} &middot;{" "}
                {v.pending_patient.dob} {v.pending_patient.details?.gender}
                <br />
                {v.pending_patient.details?.health}
                <br />
                {mode === "Quote"
                  ? "Sending a quote also registers this patient."
                  : "Rejection will leave this patient unregistered."}
              </p>
            )}
            <form
              onSubmit={submit((b) =>
                save(
                  "action",
                  {
                    ...b,
                    id: v.id,
                    action: mode === "Quote" ? "Quote" : "Decline",
                  },
                  close,
                ),
              )}
            >
              {mode === "Quote" ? (
                <>
                  <span>
                    {v.family
                      ? "The client will receive the quotation for confirmation."
                      : "Guest request. Confirm the price by phone before recording payment."}
                  </span>
                  <F
                    n="quote"
                    type="number"
                    min="0"
                    label="Quotation in RWF"
                    value={
                      v.quote ??
                      data.services.find((s) => s.name === v.service)?.price
                    }
                  />
                </>
              ) : (
                <F
                  n="reason"
                  type="area"
                  label={
                    v.family
                      ? "Reason shared with the client"
                      : "Reason for rejection"
                  }
                />
              )}
              <div className="actions">
                <button>
                  {mode === "Quote"
                    ? v.family
                      ? "Send quotation"
                      : "Set guest quotation"
                    : "Confirm rejection"}
                </button>
                <button type="button" className="plain" onClick={close}>
                  Cancel
                </button>
              </div>
            </form>
          </article>
        )
      }
      rows={rows}
      columns={["Patient", "Service", "Kigali time", "Status", "Amount"]}
      cells={(v, toggle, expanded) => [
        <button
          className="bookingDetails"
          aria-expanded={expanded}
          aria-label={"Booking details for " + v.patient}
          onClick={toggle}
        >
          <strong>{v.patient}</strong>
          <span>
            {ref(v)}
            {expanded ? <ChevronUp /> : <ChevronDown />}
          </span>
        </button>,
        v.service,
        <div>
          {fmt(v.scheduled || v.preferred)}
          <span>{v.scheduled ? "Scheduled" : "Preferred"}</span>
        </div>,
        <span className="pill" data-state={v.status}>
          {v.status}
        </span>,
        v.quote == null ? (
          "—"
        ) : (
          <div>
            {cash(v.quote)}
            <span>{cash(v.paid)} paid</span>
            {payments && (
              <strong className="invoiceBalance">
                {v.quote > v.paid ? cash(v.quote - v.paid) + " due" : "Settled"}
              </strong>
            )}
          </div>
        ),
      ]}
      render={render}
    />
  );
}
export function Accounts({ auth, data, write }) {
  const [term, set] = useState("");
  const rows = data.accounts.filter((c) =>
    [c.name, c.email, c.phone, c.id]
      .join(" ")
      .toLowerCase()
      .includes(term.trim().toLowerCase()),
  );
  const paused = data.accounts.filter((c) => c.suspended).length;
  return (
    <>
      <h2>Login accounts</h2>
      <details>
        <summary>
          + {auth ? "Create client login" : "Create demo login"}
        </summary>
        {data.canInvite ? (
          <form
            onSubmit={submit((b) =>
              write(
                "invite",
                { ...b, verifiedOffline: b.verifiedOffline === "on" },
                () => set(b.email),
              ),
            )}
          >
            <F n="name" label="Full name" />
            <F n="email" type="email" label="Login email" />
            {auth && (
              <>
                <F
                  n="password"
                  label="Initial password"
                  type="password"
                  minLength={8}
                  maxLength={128}
                  autoComplete="new-password"
                />
                <label>
                  <input type="checkbox" name="verifiedOffline" required /> I
                  verified the client's identity and ownership of this address
                  offline.
                </label>
              </>
            )}
            <button>{auth ? "Create login" : "Create demo login"}</button>
          </form>
        ) : (
          <p>
            Client login creation requires SUPABASE_SECRET_KEY on the backend.
            New clients can also book from the home page.
          </p>
        )}
      </details>
      <div className="accountCards">
        {[
          ["Logins", data.accounts.length],
          ["Active", data.accounts.length - paused],
          ["Inactive", paused],
        ].map(([title, count]) => (
          <div key={title}>
            <span>{title}</span>
            <strong>{count}</strong>
          </div>
        ))}
      </div>
      <label>
        Find a login
        <input
          type="search"
          placeholder="Name, phone, email or ID"
          value={term}
          onChange={(e) => set(e.target.value)}
        />
      </label>
      {!rows.length ? (
        <div className="box empty">No matching accounts</div>
      ) : (
        <Table
          filters={[term]}
          label="Login accounts"
          rows={rows}
          columns={[
            "Login email",
            "Role",
            "Email status",
            "Bookings",
            "Access",
          ]}
          cells={(c) => [
            <div>
              <strong>{c.email}</strong>
              <span>{c.name}</span>
            </div>,
            c.role,
            c.verified ? "Verified" : "Pending",

            data.visits.filter((v) => v.family === c.id).length,
            <span
              className="pill"
              data-state={c.suspended ? "Suspended" : "Active"}
            >
              {c.suspended ? "Inactive" : "Active"}
            </span>,
          ]}
          render={(c) => (
            <AccountEditor
              key={[c.id, c.name, c.email, c.phone, c.role, c.suspended].join(
                "|",
              )}
              account={c}
              {...{ data, write, auth }}
            />
          )}
        />
      )}
    </>
  );
}
