import Admin from "./Admin";
import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import { createClient } from "@supabase/supabase-js";
import {
  Stethoscope,
  HandHeart,
  Hospital,
  HeartPulse,
  Flower2,
  Activity,
  ArrowUpRight,
  CalendarDays,
  Phone,
  MapPin,
  UserRound,
  X,
  MessageCircle,
  HeartHandshake,
  Menu,
} from "lucide-react";
import "@fontsource-variable/manrope";
import "./style.css";

const root = createRoot(document.getElementById("root"));
async function loadConfig() {
  for (let attempt = 0; ; attempt++) {
    try {
      const response = await fetch("/api/config", {
        signal: AbortSignal.timeout(10000),
      });
      if (!response.ok) throw Error("API unavailable");
      return await response.json();
    } catch {
      const retry = attempt < 5;
      let resume;
      const ready = new Promise((resolve) => {
        resume = resolve;
      });
      root.render(
        <main className="wrap" role="status">
          <h2>UbuzimaCare</h2>
          <p>
            {retry
              ? "Connecting to the care portal…"
              : "Unable to reach the care portal. Please try again."}
          </p>
          {!retry && <button onClick={resume}>Try again</button>}
        </main>,
      );
      if (retry) setTimeout(resume, 2000);
      else attempt = -1;
      await ready;
    }
  }
}
const config = await loadConfig();
const { demo, services } = config;
const auth = !demo && createClient(config.url, config.key).auth;
let token = demo
  ? sessionStorage.demoToken
  : (await auth.getSession()).data.session?.access_token;
async function api(path, body) {
  if (auth) token = (await auth.getSession()).data.session?.access_token;
  const r = await fetch("/api/" + path, {
    method: body ? "POST" : "GET",
    headers: {
      Authorization: "Bearer " + token,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
  const data = await r.json();
  if (!r.ok) throw Object.assign(Error(data.error), { status: r.status });
  return data;
}
const icons = [Stethoscope, HandHeart, Hospital, HeartPulse, Flower2, Activity];
const date = (t) =>
  new Date(t).toLocaleString("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Africa/Kigali",
  });
function Slot({ value }) {
  const local = value
    ? new Date(Date.parse(value) + 7200000).toISOString()
    : "";
  return (
    <div className="pair">
      <label>
        Date
        <input
          type="date"
          required
          name="day"
          defaultValue={local.slice(0, 10)}
        />
      </label>
      <label>
        Time in Kigali
        <select name="time" defaultValue={local.slice(11, 16) || "09:00"}>
          {Array.from({ length: 12 }, (_, i) => (
            <option key={i}>{String(i + 7).padStart(2, "0")}:00</option>
          ))}
        </select>
      </label>
    </div>
  );
}
const dashboards = {
  admin: [
    "Administrator",
    "Manage user access and oversee all home visits.",
    "All visits",
  ],
  coordinator: [
    "Coordinator",
    "Review requests, assign clinicians and schedule care.",
    "Scheduling queue",
  ],
  clinician: [
    "Clinician",
    "Start assigned visits and share a summary with each family.",
    "My assignments",
  ],
  family: [
    "Family",
    "Request care and follow your family's visits and care plans.",
    "My visits",
  ],
};
function App() {
  const [page, show] = useState(""),
    [data, set] = useState(null),
    [error, err] = useState(""),
    [busy, lock] = useState(false),
    [service, choose] = useState("Home Nursing"),
    [menu, toggle] = useState(false),
    [filter, filterBy] = useState("All");
  const role = data?.me.role,
    staff = ["admin", "coordinator"].includes(role);
  React.useEffect(() => {
    if (location.hash.startsWith("#/dashboard/")) run(() => portal());
  }, []);
  function open(p) {
    if (p !== "Visits" && location.hash.startsWith("#/dashboard/"))
      history.replaceState(null, "", location.pathname + location.search);
    if (p === "Visits" || page === "Visits") window.scrollTo(0, 0);
    err("");
    show(p);
    toggle(false);
  }
  async function run(fn) {
    lock(true);
    err("");
    try {
      await fn();
    } catch (e) {
      if (e.status === 401 && token) {
        token = null;
        sessionStorage.removeItem("demoToken");
        set(null);
        open("Sign in");
      } else if (!page) open("Sign in");
      err(e.message);
    } finally {
      lock(false);
    }
  }
  async function portal(book = false) {
    if (!token) return open(book ? "Book sign in" : "Sign in");
    const d = await api("home");
    if (!Object.hasOwn(dashboards, d.me.role))
      throw Error("Unknown account role");
    if (!book || d.me.role !== "family")
      history.replaceState(null, "", "#/dashboard/" + d.me.role);
    set(d);
    filterBy("All");
    open(book && d.me.role === "family" ? "Book a home visit" : "Visits");
  }
  function book(name = "Home Nursing") {
    choose(name);
    run(() => portal(true));
  }
  function form(handler) {
    return (e) => {
      e.preventDefault();
      const b = Object.fromEntries(new FormData(e.currentTarget));
      if (b.day)
        b.slot = new Date(b.day + "T" + b.time + ":00+02:00").toISOString();
      run(() => handler(b));
    };
  }
  async function save(path, b) {
    await api(path, b);
    await portal();
  }
  async function login(b) {
    if (demo) {
      const response = await api("demo-login", b);
      sessionStorage.demoToken = token = response.token;
      return portal(page === "Book sign in");
    }
    const signup = page === "Create account";
    const { data, error } = signup
      ? await auth.signUp({
          email: b.email,
          password: b.password,
          options: { data: { name: b.name } },
        })
      : await auth.signInWithPassword(b);
    if (error) throw error;
    if (!data.session) {
      open("Sign in");
      return err("Check your email to confirm your account.");
    }
    token = data.session.access_token;
    await portal(page === "Book sign in");
  }
  function closeDialog() {
    if (page === "Book a home visit" && data) {
      history.replaceState(null, "", "#/dashboard/" + role);
      open("Visits");
    } else open("");
  }
  if (page === "Visits" && data) {
    const logout = () =>
      run(async () => {
        if (auth) {
          const { error } = await auth.signOut();
          if (error) throw error;
        } else await api("demo-logout", {});
        sessionStorage.removeItem("demoToken");
        token = null;
        set(null);
        open("");
      });
    const renderVisit = (v) => {
      const update = (action, b = {}) =>
        save("visits/" + v.id, { action, ...b });
      return (
        <article key={v.id + v.status + v.scheduled}>
          <b>{v.status}</b>
          <h3>
            {v.service} · {v.patient}
          </h3>
          {v.location} · {v.phone}
          <p>{v.needs}</p>
          Requested for {date(v.preferred)} CAT
          {v.scheduled && (
            <p>
              <strong>
                {v.nurse} · {date(v.scheduled)} CAT
              </strong>
              <br />
              Care plan — {v.plan}
            </p>
          )}
          {v.summary && <p>Visit summary — {v.summary}</p>}
          <details>
            <summary>Visit history</summary>
            {v.history.map((h, i) => (
              <div key={i}>
                {date(h.changed)} · {h.status}
              </div>
            ))}
          </details>
          {["Requested", "Scheduled"].includes(v.status) &&
            role !== "clinician" && (
              <>
                {staff && (
                  <form
                    onSubmit={form((b) =>
                      update("Schedule", {
                        ...b,
                        scheduled: b.slot,
                      }),
                    )}
                  >
                    <label>
                      Clinician
                      <select
                        required
                        name="clinician"
                        defaultValue={v.clinician || ""}
                      >
                        <option value="">Select clinician</option>
                        {data.people
                          .filter((p) => p.role === "clinician")
                          .map((p) => (
                            <option value={p.id} key={p.id}>
                              {p.name}
                            </option>
                          ))}
                      </select>
                    </label>
                    <Slot value={v.scheduled || v.preferred} />
                    <label>
                      Care plan
                      <textarea required name="plan" defaultValue={v.plan} />
                    </label>
                    <button>Schedule visit</button>
                  </form>
                )}
                <button
                  className="plain"
                  onClick={() =>
                    confirm("Cancel this visit?") && run(() => update("Cancel"))
                  }
                >
                  Cancel visit
                </button>
              </>
            )}
          {role === "clinician" &&
            (v.status === "Scheduled" ? (
              <button onClick={() => run(() => update("Start"))}>
                Start visit
              </button>
            ) : (
              v.status === "In progress" && (
                <form onSubmit={form((b) => update("Complete", b))}>
                  <label>
                    Family-facing summary
                    <textarea required name="summary" />
                  </label>
                  <button>Complete visit</button>
                </form>
              )
            ))}
        </article>
      );
    };
    if (role === "admin")
      return (
        <Admin
          data={data}
          demo={demo}
          busy={busy}
          error={error}
          home={() => open("")}
          refresh={() => run(() => portal())}
          logout={logout}
          renderVisit={renderVisit}
          renderUser={(p) => (
            <div className="row" key={p.id}>
              <div style={{ minWidth: 0, overflowWrap: "anywhere" }}>
                <strong>{p.name}</strong>
                {!demo && (
                  <span>
                    {p.email} -{" "}
                    {p.verified ? "Verified" : "Awaiting verification"}
                  </span>
                )}
                <span>{p.id}</span>
              </div>
              <select
                aria-label={"Role for " + (p.email || p.name)}
                disabled={
                  demo ||
                  p.role === "admin" ||
                  (!p.verified && p.role === "family")
                }
                value={p.role}
                onChange={(e) =>
                  run(() => save("role", { id: p.id, role: e.target.value }))
                }
              >
                {["admin", "family", "coordinator", "clinician"].map((x) => (
                  <option
                    disabled={x === "admin" || (!p.verified && x !== "family")}
                    key={x}
                  >
                    {x}
                  </option>
                ))}
              </select>
            </div>
          )}
        />
      );
    const title = dashboards[role];
    const counts =
      role === "clinician"
        ? ["Scheduled", "In progress", "Completed"]
        : ["Requested", "Scheduled", "In progress"];
    return (
      <main className="portal">
        <header>
          <div className="wrap row">
            <button
              className="brand"
              aria-label="Home"
              onClick={() => open("")}
            >
              <img src="/logo.png" alt="UbuzimaCare" />
            </button>
            <button className="plain" onClick={() => open("")}>
              Home
            </button>
          </div>
        </header>
        <section className="wrap">
          <b>UBUZIMACARE {demo && " / LOCAL DEMO"}</b>
          <h1>{title[0]} dashboard</h1>
          <p>{title[1]}</p>
          <div className="stats">
            {counts.map((status) => (
              <button
                key={status}
                aria-pressed={filter === status}
                onClick={() => filterBy(filter === status ? "All" : status)}
              >
                <span>{status}</span>
                <strong>
                  {data.visits.filter((v) => v.status === status).length}
                </strong>
              </button>
            ))}
          </div>
          {error && <div role="alert">{error}</div>}
          <fieldset disabled={busy}>
            {page === "Visits" && (
              <>
                <strong>
                  {data.me.name} · {role}
                </strong>
                <div className="actions">
                  {role === "family" && (
                    <button onClick={() => book()}>New visit</button>
                  )}
                  <button className="plain" onClick={() => run(() => portal())}>
                    Refresh
                  </button>
                  <button className="plain" onClick={() => logout()}>
                    Sign out
                  </button>
                </div>
                <h2>{title[2]}</h2>
                <select
                  aria-label="Filter visits"
                  value={filter}
                  onChange={(e) => filterBy(e.target.value)}
                >
                  {[
                    "All",
                    "Requested",
                    "Scheduled",
                    "In progress",
                    "Completed",
                    "Cancelled",
                  ].map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
                {!data.visits.some(
                  (v) => filter === "All" || v.status === filter,
                ) && <p>No matching visits.</p>}
                {data.visits
                  .filter((v) => filter === "All" || v.status === filter)
                  .map((v) => {
                    return renderVisit(v);
                  })}
              </>
            )}
          </fieldset>
        </section>
      </main>
    );
  }
  return (
    <>
      <header>
        <div className="wrap row">
          <a className="brand" href="#" aria-label="UbuzimaCare home">
            <img src="/logo.png" alt="UbuzimaCare" />
          </a>
          <nav className={menu ? "expanded" : ""}>
            {["Home", "Services", "How it works", "About us", "Contact"].map(
              (x, i) => (
                <a
                  key={x}
                  onClick={() => toggle(false)}
                  href={i ? "#" + x.split(" ")[0] : "#"}
                >
                  {x}
                </a>
              ),
            )}
          </nav>
          <button className="plain" onClick={() => run(() => portal())}>
            <UserRound size={18} />
            {token ? "Dashboard" : "Sign in"}
          </button>
          <button className="top" onClick={() => book()}>
            Book a visit <ArrowUpRight size={18} />
          </button>
          <button
            className="mobile plain"
            aria-label="Menu"
            onClick={() => toggle(!menu)}
          >
            <Menu />
          </button>
        </div>
      </header>
      <main>
        <div className="hero">
          <div className="wrap split">
            <div>
              <small>
                <MapPin size={16} /> Serving Kigali, Rwanda
              </small>
              <h1>
                Professional care,
                <br />
                <em>right at home.</em>
              </h1>
              <p>
                From home nursing to elderly care, our team brings
                compassionate, personalized healthcare to your doorstep.
              </p>
              <div className="actions">
                <button onClick={() => book()}>
                  <CalendarDays size={19} />
                  Book a home visit
                </button>
                <a className="btn" href="tel:0782166408">
                  <Phone size={18} />
                  0782 166 408
                </a>
              </div>
            </div>
            <div className="photo">
              <img
                src="/care.png"
                alt="A nurse and an older woman sharing a smile at home"
              />
              <div className="badge">
                <i>
                  <HeartHandshake />
                </i>
                <div>
                  Family-centered care<span>Support at every step</span>
                </div>
              </div>
            </div>
          </div>
        </div>
        <section className="wrap" id="Services">
          <b>OUR SERVICES</b>
          <h2>Care tailored to your needs</h2>
          <div className="grid">
            {icons.map((Icon, i) => (
              <button
                key={i}
                className="card"
                onClick={() => book(services[i].name)}
              >
                <i>
                  <Icon />
                </i>
                <ArrowUpRight className="arrow" />
                <strong>{services[i].name}</strong>
                <span>{services[i].description}</span>
              </button>
            ))}
          </div>
        </section>
        <div className="hero" id="How">
          <section className="wrap">
            <b>HOW IT WORKS</b>
            <h2>From request to home visit</h2>
            <div className="grid">
              {[
                "Choose a service and tell us when and where you need support.",
                "A coordinator reviews your request and shares a care plan and visit time.",
                "Meet your clinician at home and follow visit updates in your portal.",
              ].map((x, i) => (
                <div key={x}>
                  <b>0{i + 1}</b>
                  <p>{x}</p>
                </div>
              ))}
            </div>
            <button onClick={() => book()}>Book a home visit</button>
          </section>
        </div>
        <section className="wrap" id="About">
          <b>ABOUT US</b>
          <h2>Ubuzima means life and health</h2>
          <p>
            We help families in Kigali coordinate care at home, including the
            transition from hospital to home. Our mission is to make quality
            healthcare more accessible across Rwanda.
          </p>
          <strong>
            Compassion · Safety · Professionalism · Respect · Reliability ·
            Integrity
          </strong>
        </section>
      </main>
      <footer id="Contact">
        <div className="wrap actions">
          <strong>UbuzimaCare</strong>
          <a href="https://wa.me/250782166408">
            <MessageCircle size={18} /> WhatsApp
          </a>
          <a href="tel:0782166408">0782166408</a>
          <a href="tel:07090593382">07090593382</a>
          <a href="mailto:ubuzimacare01@gmail.com">ubuzimacare01@gmail.com</a>
        </div>
      </footer>
      {page && (
        <dialog
          ref={(el) => {
            if (el && !el.open) el.showModal();
          }}
          onCancel={closeDialog}
          aria-label={page}
        >
          <div className="row">
            <h3>{page === "Book sign in" ? "Sign in to book" : page}</h3>
            <button className="plain" aria-label="Close" onClick={closeDialog}>
              <X />
            </button>
          </div>
          {demo && (
            <p className="notice">
              Local demo · Use fictional information only
            </p>
          )}
          {error && <div role="alert">{error}</div>}
          <fieldset disabled={busy}>
            {["Sign in", "Book sign in", "Create account"].includes(page) && (
              <form onSubmit={form(login)}>
                {page === "Create account" && (
                  <label>
                    Full name
                    <input name="name" required />
                  </label>
                )}
                <label>
                  Email
                  <input
                    type="email"
                    name="email"
                    autoComplete="username"
                    required
                  />
                </label>
                <label>
                  Password
                  <input
                    type="password"
                    name="password"
                    autoComplete={
                      page === "Create account"
                        ? "new-password"
                        : "current-password"
                    }
                    minLength={page === "Create account" ? 8 : 1}
                    required
                  />
                </label>
                <button>
                  {page === "Create account" ? "Register" : "Sign in"}
                </button>
                {demo ? (
                  <details className="demo-help">
                    <summary>Demo login details</summary>Use password{" "}
                    <strong>CareDemo1!</strong> with any of these emails:
                    {Object.keys(dashboards).map((r) => (
                      <span key={r}>{r}@example.com</span>
                    ))}
                  </details>
                ) : (
                  <button
                    type="button"
                    className="plain"
                    onClick={() =>
                      open(
                        page === "Create account"
                          ? "Sign in"
                          : "Create account",
                      )
                    }
                  >
                    {page === "Create account" ? "Sign in" : "Create account"}
                  </button>
                )}
              </form>
            )}
            {page === "Book a home visit" && (
              <form
                onSubmit={form((b) =>
                  save("visits", { ...b, preferred: b.slot, consent: true }),
                )}
              >
                <label>
                  Service
                  <select
                    name="service"
                    value={service}
                    onChange={(e) => choose(e.target.value)}
                  >
                    {services.map((s) => (
                      <option key={s.name}>{s.name}</option>
                    ))}
                  </select>
                </label>
                <span>
                  {services.find((s) => s.name === service).description}
                </span>
                <div className="pair">
                  <label>
                    Patient name
                    <input required maxLength={120} name="patient" />
                  </label>
                  <label>
                    Phone or WhatsApp
                    <input
                      required
                      type="tel"
                      name="phone"
                      placeholder="0781234567"
                      pattern="\+?[0-9]{9,15}"
                    />
                  </label>
                </div>
                <label>
                  Patient location
                  <input
                    required
                    maxLength={120}
                    name="location"
                    placeholder="District, sector, street and house"
                  />
                </label>
                Preferred visit
                <Slot />
                <label>
                  Brief description of needs
                  <textarea required maxLength={1200} name="needs" />
                </label>
                <label>
                  <input type="checkbox" required /> I have permission to share
                  these details with the care team.
                </label>
                <button>Request visit</button>
              </form>
            )}
          </fieldset>
        </dialog>
      )}
    </>
  );
}
root.render(<App />);
