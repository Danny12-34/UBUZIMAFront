import { nextStep } from "./bookingSteps";
import React from "react";
import { FeedbackForm, Instruction, F, submit, fmt, cash, ref } from "./Forms";
export default function Visit({ download, v, data, save, book }) {
  const owner = data.me.role === "owner",
    s = v.status,
    billing = ["Awaiting payment", "Awaiting approval"].includes(s),
    completed = s === "Completed",
    balance = v.quote - v.paid;
  const act = (action, b = {}) => save("action", { id: v.id, action, ...b });
  const reason = (action) => (
    <details>
      <summary>{action}</summary>
      <form onSubmit={submit((b) => act(action, b))}>
        <F n="reason" type="area" label="Reason or requested changes" />
        <button>{action}</button>
      </form>
    </details>
  );
  return (
    <article className="visit">
      <div className="row">
        <b>{ref(v)}</b>
        <span className="pill">{s === "Requested" ? "Pending review" : s}</span>
      </div>
      <h3>{v.service}</h3>
      <div className="bookingGuide">
        <strong>Next step</strong>
        <div>{nextStep(v, owner)}</div>
      </div>
      {!owner && ["Confirmed", "Scheduled"].includes(s) && (
        <Instruction data={data} name="preparation" />
      )}
      {!owner && balance > 0 && (billing || completed) && (
        <Instruction data={data} name="payment" />
      )}
      <strong>{v.patient}</strong> · {fmt(v.scheduled || v.preferred)}{" "}
      {v.scheduled ? "" : "requested"}
      <details>
        <summary>Booking history</summary>
        {owner && (
          <strong>
            Client · {data.clients.find((c) => c.id === v.family)?.name}
          </strong>
        )}
        <div>
          {v.location} · {v.phone}
        </div>
        <div>{v.booking_email}</div>
        {owner && !v.family && v.booking_email && (
          <button
            type="button"
            onClick={() => save("booking-login", { code: v.id })}
          >
            Set up client login
          </button>
        )}
        <div>{v.needs}</div>
        {v.attached && (
          <button onClick={() => download(v.id)}>Download referral PDF</button>
        )}
        <div>
          {fmt(v.preferred)} · {v.frequency}
          {v.alternate && " or " + fmt(v.alternate)}
        </div>
        {v.history?.map((h, i) => (
          <span key={i}>
            {fmt(h.changed)} · {h.status}
          </span>
        ))}
      </details>
      {v.reason && <p>{v.reason}</p>}
      {v.quote != null && (
        <div className="inset">
          <strong>
            {billing ||
            ["Confirmed", "Scheduled", "In progress", "Completed"].includes(s)
              ? "Invoice"
              : "Quotation"}{" "}
            · {cash(v.quote)}
          </strong>
          {(billing || completed || v.payments?.length > 0) && (
            <>
              <div>
                {balance === 0
                  ? "Paid"
                  : v.paid
                    ? "Partially paid"
                    : v.payments?.length
                      ? "Refunded"
                      : "Unpaid"}{" "}
                · Balance {cash(balance)}
              </div>
              {v.payments?.map((p) => (
                <details key={p.id}>
                  <summary>
                    {p.amount < 0 ? "Refund" : "Receipt"} #{p.id} ·{" "}
                    {cash(Math.abs(p.amount))}
                  </summary>
                  UbuzimaCare · {ref(v)}
                  <br />
                  {fmt(p.created)} · {p.method} · {p.reference}
                  <button
                    className="plain"
                    onClick={(e) => {
                      const d = e.currentTarget.closest("details");
                      d.classList.add("printable");
                      window.print();
                      d.classList.remove("printable");
                    }}
                  >
                    Print receipt
                  </button>
                </details>
              ))}
              {owner &&
                (billing || completed) &&
                v.quote > 0 &&
                [
                  { label: "payment", limit: balance, refund: false },
                  { label: "refund", limit: v.paid, refund: true },
                ].map(
                  ({ label, limit, refund }) =>
                    limit > 0 && (
                      <details key={label}>
                        <summary>Record {label}</summary>
                        <form
                          onSubmit={submit((b) =>
                            save("payment", {
                              ...b,
                              id: v.id,
                              refund,
                            }),
                          )}
                        >
                          <F
                            n="amount"
                            label="Amount in RWF"
                            type="number"
                            min="1"
                            max={limit}
                            value={refund ? "" : limit}
                          />
                          <F
                            n="method"
                            label="Method"
                            options={[
                              "MTN MoMo",
                              "Airtel Money",
                              "Bank transfer",
                              "Cash",
                            ]}
                          />
                          <F
                            n="reference"
                            label="Unique transaction or cash reference"
                          />
                          <button>Record {label}</button>
                        </form>
                      </details>
                    ),
                )}
            </>
          )}
        </div>
      )}
      {!owner && s === "Awaiting confirmation" && (
        <button onClick={() => act("Accept")}>Accept quotation</button>
      )}
      {s === "Awaiting confirmation" && reason("Revise")}
      {owner && s === "Awaiting approval" && (
        <button onClick={() => act("Approve")}>Approve booking</button>
      )}
      {owner && ["Confirmed", "Scheduled"].includes(s) && (
        <button onClick={() => act("Start")}>Start care</button>
      )}
      {owner && s === "In progress" && (
        <form onSubmit={submit((b) => act("Complete", b))}>
          <F n="summary" label="Care summary for the client" type="area" />
          <F n="followup" label="Follow-up instructions (optional)" optional />
          <button>Complete booking</button>
        </form>
      )}
      {v.paid === 0 &&
        !["Completed", "In progress", "Declined", "Cancelled"].includes(s) &&
        reason("Cancel")}
      {completed && (
        <>
          <div className="inset">
            <strong>Care summary</strong>
            <div>{v.summary}</div>
            {v.followup}
          </div>
          {v.rating ? (
            <div>
              ★ {v.rating}/5 · {v.feedback}
            </div>
          ) : (
            !owner && <FeedbackForm send={(b) => act("Feedback", b)} />
          )}
          {!owner && (
            <button className="plain" onClick={() => book(v)}>
              Request follow-up
            </button>
          )}
        </>
      )}
    </article>
  );
}
