import {
  UserRound,
  CalendarDays,
  ClipboardList,
  ArrowRight,
} from "lucide-react";
import "./booking.css";
import React, { useState } from "react";
export const fmt = (x) =>
  new Date(x).toLocaleString("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Africa/Kigali",
  });
export const cash = (n) => Number(n).toLocaleString("en-US") + " RWF";
export const ref = (v) =>
  "UBC-" +
  new Date(v.created).getUTCFullYear() +
  "-" +
  String(v.reference).padStart(4, "0");
export const utc = (s) => (s ? new Date(s + ":00+02:00").toISOString() : null);
export function F({
  n,
  label,
  value,
  type = "text",
  options,
  optional = false,
  ...props
}) {
  const attrs = {
    name: n,
    required: !optional,
    defaultValue: value ?? "",
    ...(type === "text" ? { maxLength: n === "location" ? 500 : 150 } : {}),
    ...props,
  };
  return (
    <label>
      {label}
      {options ? (
        <select {...attrs}>
          <option value="">Choose…</option>
          {options.map((x) =>
            typeof x === "string" ? (
              <option key={x}>{x}</option>
            ) : (
              <option key={x.id} value={x.id}>
                {x.name}
              </option>
            ),
          )}
        </select>
      ) : type === "area" ? (
        <textarea rows={3} maxLength={1200} {...attrs} />
      ) : (
        <input type={type} {...attrs} />
      )}
    </label>
  );
}
export function submit(fn) {
  return (e) => {
    e.preventDefault();
    fn(Object.fromEntries(new FormData(e.currentTarget)));
  };
}
export function Patient({ data, save, record: p = {}, done, book }) {
  return (
    <form
      className="intake"
      onSubmit={(e) => {
        const mode = e.nativeEvent.submitter?.value;
        submit((b) => {
          if (mode === "booking") return book({ newPatient: b });
          save("patient", { ...b, id: p.id, consent: true }, done);
        })(e);
      }}
    >
      <PatientFields data={data} p={p} />
      <label>
        <input type="checkbox" required /> I have permission to share this
        patient's details with UbuzimaCare.
      </label>
      <div className="actions">
        <button>Save patient</button>
        {!p.id && book && (
          <button value="booking" className="plain">
            Continue to booking
          </button>
        )}
      </div>
    </form>
  );
}
function HealthField({ p = {} }) {
  return (
    <F
      n="health"
      label="Relevant health information (optional)"
      type="area"
      optional
      value={p.details?.health ?? p.health}
    />
  );
}
function PatientFields({ data, p = {}, booking = false }) {
  return (
    <>
      <Instruction data={data} name="registration" />
      <div className="pair">
        <F n="name" label="Patient name" value={p.name} />
        <F
          n="relationship"
          label="Relationship to you"
          placeholder="Self, parent, child…"
          value={p.relationship}
        />
      </div>
      <div className="pair">
        <F
          n="dob"
          label="Date of birth (optional)"
          type="date"
          max={new Date(Date.now() + 7200000).toISOString().slice(0, 10)}
          optional
          value={p.birth ?? p.dob}
        />
        <F
          n="gender"
          label="Gender (optional)"
          optional
          value={p.details?.gender ?? p.gender}
        />
      </div>
      <F
        n="location"
        label="Home address"
        placeholder="Province, district, sector, cell, village, street and house"
        value={p.location}
      />
      <F
        n="emergency"
        label="Emergency contact (optional)"
        optional
        value={p.details?.emergency ?? p.emergency}
      />
      {!booking && <HealthField p={p} />}
    </>
  );
}
export function Booking({
  data,
  save,
  initialService,
  done,
  initial = {},
  guest = false,
}) {
  const service = initial.service || initialService || data.services[0].name;
  const [selected, pick] = useState(initial.patient_id || "");
  const patient = data.patients.find((p) => p.id === selected);
  const info = data.services.find((s) => s.name === service);
  const [upload, setUpload] = useState({});
  function attach(e) {
    const file = e.target.files[0];
    if (!file) return setUpload({});
    if (file.size > 2097152) {
      e.target.value = "";
      return setUpload({ error: "Choose a PDF up to 2 MB." });
    }
    setUpload({ busy: true });
    const reader = new FileReader();
    reader.onload = () =>
      setUpload({ name: file.name, pdf: reader.result.split(",")[1] });
    reader.onerror = () => setUpload({ error: "Unable to read document." });
    reader.readAsDataURL(file);
  }

  const earliest = () =>
    new Date((Math.floor(Date.now() / 60000) + 1) * 60000 + 7200000)
      .toISOString()
      .slice(0, 16);
  function send(b) {
    const {
      name,
      relationship,
      dob,
      gender,
      health,
      emergency,
      location,
      phone,
      preferred,
      alternate,
      needs,
      frequency,
    } = b;
    save(
      "visits",
      {
        service,
        email: b.email,
        phone,
        location,
        needs,
        frequency,
        preferred: utc(preferred),
        alternate: utc(alternate),
        consent: true,
        pdf: upload.pdf,
        ...(patient
          ? { patient_id: patient.id }
          : {
              newPatient: {
                name,
                relationship,
                dob,
                gender,
                health,
                emergency,
                location,
              },
            }),
      },
      done,
    );
  }
  return (
    <form className="careRequest" onSubmit={submit(send)}>
      <div className="requestBanner">
        <b>UBUZIMACARE</b>
        <h2>Request home care</h2>
        <span>
          {guest ? "No account required. " : ""}We'll call you to confirm
          availability.
        </span>
      </div>
      <Instruction data={data} name="booking" />
      <div className="requestGrid">
        <section>
          <h3>
            <UserRound />
            Patient details
          </h3>
          {data.patients.length > 0 && (
            <label>
              Patient
              <select
                name="patient_id"
                value={selected}
                onChange={(e) => pick(e.target.value)}
              >
                <option value="">Register a new patient</option>
                {data.patients.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} &middot; {p.location}
                  </option>
                ))}
              </select>
            </label>
          )}
          {patient ? (
            <F
              key={patient.id}
              label="Care address and directions"
              n="location"
              value={patient.location}
            />
          ) : (
            <PatientFields booking data={data} p={initial.newPatient} />
          )}
          <F
            n="email"
            type="email"
            label="Email address"
            value={data.me.email}
            autoComplete="email"
            readOnly={!guest}
            placeholder="you@example.com"
          />
          <span>
            {guest
              ? "Used for sign-in and booking tracking only. No email will be sent."
              : "Your registered email address."}
          </span>
          <F
            n="phone"
            type="tel"
            label="Phone or WhatsApp"
            value={initial.phone || data.me.phone}
            placeholder="07XX XXX XXX"
            autoComplete="tel"
            maxLength={28}
            onInput={(e) =>
              e.target.setCustomValidity(
                /^\+?\d{9,15}$/.test(e.target.value.replace(/[\s().-]/g, ""))
                  ? ""
                  : "Enter a phone number with 9 to 15 digits.",
              )
            }
          />
        </section>
        <section>
          <h3>
            <CalendarDays />
            Service preferences
          </h3>
          <div className="serviceNote">
            <strong className="selectedService">{service}</strong>
            {info?.description}
            {info?.price != null && (
              <strong>Guide price &middot; {cash(info.price)}</strong>
            )}
          </div>
          <F
            n="preferred"
            label="Preferred date and time (Kigali)"
            type="datetime-local"
            min={earliest()}
            onFocus={(e) => (e.target.min = earliest())}
          />
          <div className="pair">
            <F
              n="alternate"
              label="Alternative time (optional)"
              type="datetime-local"
              min={earliest()}
              onFocus={(e) => (e.target.min = earliest())}
              optional
            />
            <F
              n="frequency"
              label="Frequency"
              options={["Once", "Daily", "Weekly", "Monthly"]}
              value="Once"
            />
          </div>
        </section>
        <section>
          <h3>
            <ClipboardList />
            Care needs
          </h3>
          {!patient && <HealthField p={initial.newPatient} />}
          <F
            n="needs"
            maxLength={1500}
            label="How can we help?"
            type="area"
            placeholder="Describe the support needed at home"
          />
          <label>
            Referral PDF (optional, up to 2 MB)
            <input
              type="file"
              accept="application/pdf"
              disabled={upload.busy}
              onChange={attach}
            />
          </label>
          {upload.error && <div role="alert">{upload.error}</div>}
        </section>
      </div>
      <div className="requestEnd">
        <label>
          <input type="checkbox" required /> I have permission to request care
          and share these details with UbuzimaCare.
        </label>
        <button disabled={upload.busy || !!upload.error}>
          Submit request <ArrowRight size={18} />
        </button>
      </div>
    </form>
  );
}
export function Instruction({ data, name }) {
  const text = data.company.instructions?.[name];
  return text ? <div className="guidance">{text}</div> : null;
}

export function FeedbackForm({ send }) {
  return (
    <form onSubmit={submit(send)}>
      <F
        n="rating"
        label="Rate your experience out of 5"
        options={["5", "4", "3", "2", "1"]}
      />
      <F n="feedback" type="area" label="Feedback" />
      <button>Send feedback</button>
    </form>
  );
}
