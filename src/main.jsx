import { guestStep } from "./bookingSteps";
import { Booking } from "./Forms";
import { LoginSettings } from "./LoginSettings";
import Portal from "./Portal";
import "./admin.css";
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
  ClipboardList,
  Bandage,
  Scissors,
  CirclePlus,
  ArrowRight,
  Menu,
} from "lucide-react";
import "@fontsource-variable/manrope";
import "./style.css";
import "./theme.css";
import "./clientBlue.css";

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
const linkType = new URLSearchParams(location.hash.slice(1)).get("type");
const auth = !demo && createClient(config.url, config.key).auth;
let token = demo
  ? sessionStorage.demoToken
  : (await auth.getSession()).data.session?.access_token;
async function api(path, body, { guest = false } = {}) {
  if (!guest && auth)
    token = (await auth.getSession()).data.session?.access_token;
  const r = await fetch("/api/" + path, {
    method: body ? "POST" : "GET",
    headers: {
      ...(!guest && token ? { Authorization: "Bearer " + token } : {}),
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
  if (r.ok && path.startsWith("document/")) return r.blob();
  const data = await r.json();
  if (!r.ok) throw Object.assign(Error(data.error), { status: r.status });
  return data;
}
const icons = [
  Stethoscope,
  HandHeart,
  Hospital,
  HeartPulse,
  Flower2,
  Activity,
  Bandage,
  Scissors,
  CirclePlus,
];
const dashboards = { owner: true, client: true };
function App() {
  const [page, show] = useState(
      auth &&
        token &&
        ["recovery", "invite", "signup", "magiclink"].includes(linkType)
        ? "Set password"
        : "",
    ),
    [data, set] = useState(null),
    [error, err] = useState(""),
    [busy, lock] = useState(false),
    [service, choose] = useState("Home Nursing"),
    [menu, toggle] = useState(false),
    [receipt, setReceipt] = useState(null);
  const [sessionRole, setSessionRole] = useState(null);
  const role = data?.me.role ?? sessionRole;
  const canBook = !token || role === "client";
  React.useEffect(() => {
    if (location.hash.startsWith("#/dashboard/")) run(() => portal());
    else if (token)
      api("session")
        .then(({ role }) => setSessionRole(role))
        .catch((e) => {
          if (e.status === 401) {
            token = null;
            sessionStorage.removeItem("demoToken");
          }
          setSessionRole(null);
        });
  }, []);
  function open(p) {
    if (p !== "Portal" && location.hash.startsWith("#/dashboard/"))
      history.replaceState(null, "", location.pathname + location.search);
    if (p === "Portal" || page === "Portal") window.scrollTo(0, 0);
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
      if (
        (e.status === 401 || e.message.startsWith("Portal access suspended")) &&
        token &&
        page !== "Request home care"
      ) {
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
    if (!token) return open(book ? "Request home care" : "Sign in");
    let d;
    try {
      d = await api("home");
    } catch (e) {
      if (!book) throw e;
      if (e.status !== 401) {
        open("Request home care");
        window.scrollTo(0, 0);
        return;
      }
      token = null;
      sessionStorage.removeItem("demoToken");
      set(null);
      setSessionRole(null);
      open("Request home care");
      window.scrollTo(0, 0);
      return;
    }
    if (book && d.me.role === "owner") {
      setSessionRole("owner");
      open("Request home care");
      window.scrollTo(0, 0);
      return;
    }
    d.startBooking = book && d.me.role === "client";
    Object.assign(config.company, d.company);
    services.splice(0, services.length, ...d.services);
    if (!Object.hasOwn(dashboards, d.me.role))
      throw Error("Unknown account role");
    history.replaceState(null, "", "#/dashboard/" + d.me.role);
    set(d);
    open("Portal");
  }
  function book(name = "Home Nursing") {
    choose(name);

    if (!token || role === "owner") {
      open("Request home care");
      window.scrollTo(0, 0);
      return;
    }
    run(() => portal(true));
  }
  function form(handler) {
    return (e) => {
      e.preventDefault();
      const b = Object.fromEntries(new FormData(e.currentTarget));

      run(() => handler(b));
    };
  }
  async function login(b) {
    if (demo) {
      const response = await api("demo-login", b);
      sessionStorage.demoToken = token = response.token;
      return portal();
    }
    const { data, error } = await auth.signInWithPassword(b);
    if (error) throw error;
    token = data.session.access_token;
    await portal();
  }
  function closeDialog() {
    setReceipt(null);
    open("");
  }
  if (page === "Request home care")
    return (
      <main className="publicRequest">
        <div className="requestWrap">
          <div className="row">
            <a className="brand" href="#" onClick={closeDialog}>
              <img src="/logo.png" alt="UbuzimaCare home" />
            </a>
            <button className="plain" onClick={closeDialog}>
              Back to home
            </button>
          </div>
          {demo && (
            <span>Local demo &middot; Use fictional information only</span>
          )}
          {role === "owner" && (
            <p>
              Guest request. Enter the client&apos;s email so the booking
              appears in their account.
            </p>
          )}
          <fieldset disabled={busy}>
            <Booking
              key={service}
              data={{ services, company: config.company, patients: [], me: {} }}
              initialService={service}
              guest
              save={(path, b) =>
                run(async () => {
                  const result = await api(path, b, { guest: true });
                  setReceipt({ ...result, email: b.email });
                  open("Request received");
                  window.scrollTo(0, 0);
                })
              }
            />
          </fieldset>
          {error && <div role="alert">{error}</div>}
        </div>
      </main>
    );
  if (page === "Portal" && data) {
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
    return (
      <Portal
        auth={auth}
        download={(id) =>
          run(async () => {
            const blob = await api("document/" + id);
            const a = document.createElement("a");
            a.href = URL.createObjectURL(blob);
            a.download = "care-document.pdf";
            a.click();
            setTimeout(() => URL.revokeObjectURL(a.href), 60000);
          })
        }
        data={data}
        demo={demo}
        initialService={service}
        busy={busy}
        error={error}
        logout={logout}
        home={() => open("")}
        refresh={() => run(() => portal())}
        save={(path, b, done) =>
          run(async () => {
            const result = await api(path, b);
            await portal();
            done?.(result);
          })
        }
      />
    );
  }
  const company = config.company;
  return (
    <div className="landing">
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
          {canBook && (
            <button
              className="top"
              onClick={() =>
                document.getElementById("Services").scrollIntoView()
              }
            >
              Book care <ArrowUpRight size={18} />
            </button>
          )}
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
        <div className="hero landingHero">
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
                Choose home nursing, elderly care or recovery support for your
                family in Kigali. Tell us where and when you need care.
              </p>
              <div className="actions">
                {canBook && (
                  <button
                    onClick={() =>
                      document.getElementById("Services").scrollIntoView()
                    }
                  >
                    <CalendarDays size={19} />
                    Explore services
                  </button>
                )}
                <a className="btn" href={"tel:" + company.phone}>
                  <Phone size={18} />
                  {company.phone}
                </a>
              </div>
              <button
                type="button"
                className="trackLink"
                onClick={() => open("Track a booking")}
              >
                <ClipboardList size={17} />
                Track a booking <ArrowRight size={16} />
              </button>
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
          <div className="servicesHeading">
            <h2>What care do you need?</h2>
            <p>Choose a service to start your request.</p>
          </div>
          <div className="grid">
            {services.map((service, i) => {
              const Icon = icons[i % icons.length];
              return (
                <button
                  key={service.name}
                  className="card"
                  onClick={() => book(service.name)}
                >
                  <i>
                    <Icon />
                  </i>
                  <ArrowUpRight className="arrow" />
                  <strong>{service.name}</strong>
                  <span>{service.description}</span>
                  {service.price != null && (
                    <span className="guidePrice">
                      Guide price &middot;{" "}
                      {Number(service.price).toLocaleString("en-US")} RWF
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </section>
        <div className="hero" id="How">
          <section className="wrap">
            <b>HOW IT WORKS</b>
            <h2>How to get care at home</h2>
            <div className="grid">
              {[
                "Choose a service and tell us when and where you need support.",
                "Review the quotation and pay the agreed amount. Our team confirms your visit after payment.",
                "Get support at home. Check your portal for receipts, care notes and follow-up instructions.",
              ].map((x, i) => (
                <div key={x}>
                  <b>0{i + 1}</b>
                  <h3>
                    {
                      ["Request care", "Confirm your booking", "Receive care"][
                        i
                      ]
                    }
                  </h3>
                  <p>{x}</p>
                </div>
              ))}
            </div>
            {canBook && (
              <button
                onClick={() =>
                  document.getElementById("Services").scrollIntoView()
                }
              >
                Request home care
              </button>
            )}
          </section>
        </div>
        <section className="wrap" id="About">
          <div>
            <b>ABOUT US</b>
            <h2>Ubuzima means life and health</h2>
          </div>
          <div>
            <p>
              {company.mission} Our vision is to become one of Rwanda's most
              trusted home healthcare providers. After discharge, we coordinate
              care with your family and healthcare team.
            </p>
            <ul>
              {[
                "Compassion",
                "Safety",
                "Professionalism",
                "Respect",
                "Reliability",
                "Integrity",
              ].map((value) => (
                <li key={value}>{value}</li>
              ))}
            </ul>
          </div>
        </section>
      </main>
      <footer id="Contact">
        <div className="wrap actions">
          <strong>
            UbuzimaCare<span>Home care in Kigali, Rwanda</span>
          </strong>
          <a
            href={
              "https://wa.me/" +
              company.phone.replace(/\D/g, "").replace(/^0/, "250")
            }
          >
            <MessageCircle size={18} /> WhatsApp
          </a>
          <a href={"tel:" + company.phone}>{company.phone}</a>
          <a href={"mailto:" + company.email}>{company.email}</a>
        </div>
      </footer>
      {page && (
        <dialog
          className={page === "Request home care" ? "landingBooking wide" : ""}
          ref={(el) => {
            if (el && !el.open) el.showModal();
          }}
          onCancel={closeDialog}
          aria-label={page}
        >
          <div className="row">
            <h3>{page}</h3>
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
            {page === "Request received" && (
              <>
                <p>
                  Booking reference <strong>#{receipt.reference}</strong>
                </p>
                <p>
                  Status - <strong>{receipt.status}</strong>
                  <br />
                  {guestStep(receipt.status)}
                </p>
                <p>
                  Save your private code now. Open Sign in and choose Track a
                  booking with your email and code. No confirmation email is
                  needed to check this request.
                </p>
                <p className="notice">
                  {demo
                    ? "Demo only. New demo accounts use password 1234567890."
                    : "No email will be sent. Existing clients can sign in as usual. For full account access, contact the care team by phone."}
                </p>
                <label>
                  Private booking code
                  <input
                    aria-label="Private booking code"
                    readOnly
                    value={receipt.code}
                    onFocus={(e) => e.target.select()}
                  />
                </label>
                <button
                  onClick={() =>
                    run(async () => {
                      const result = await api(
                        "booking-status",
                        { code: receipt.code, email: receipt.email },
                        { guest: true },
                      );
                      setReceipt({ ...receipt, ...result });
                    })
                  }
                >
                  Refresh status
                </button>
                {!token && (
                  <button onClick={() => open("Sign in")}>Sign in</button>
                )}
                <button onClick={closeDialog}>Done</button>
              </>
            )}
            {page === "Set password" && (
              <LoginSettings
                auth={auth}
                recovery
                finish={() => run(() => portal())}
              />
            )}
            {page === "Track a booking" && (
              <form
                onSubmit={form(async (b) => {
                  const result = await api("booking-status", b, {
                    guest: true,
                  });
                  setReceipt(result);
                  open("Booking status");
                })}
              >
                <label>
                  Booking email
                  <input type="email" name="email" required />
                </label>
                <label>
                  Private booking code
                  <input name="code" autoComplete="off" required />
                </label>
                <button>Check status</button>
              </form>
            )}
            {page === "Booking status" && (
              <>
                <p>
                  Booking reference <strong>#{receipt.reference}</strong>
                </p>
                <p>
                  Status - <strong>{receipt.status}</strong>
                  <br />
                  {guestStep(receipt.status)}
                </p>
                <button onClick={closeDialog}>Done</button>
              </>
            )}
            {page === "Sign in" && (
              <form key={page} onSubmit={form(login)}>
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
                    autoComplete="current-password"
                    required
                  />
                </label>
                <button>Sign in</button>
                <button
                  type="button"
                  className="plain"
                  onClick={() => open("Track a booking")}
                >
                  Track a booking
                </button>
                {demo ? (
                  <details className="demo-help">
                    <summary>Demo login details</summary>Use CareDemo1! for the
                    sample accounts, or 1234567890 for new demo bookings. The
                    demo Owner can reset client passwords under Accounts.
                    {Object.keys(dashboards).map((r) => (
                      <span key={r}>{r}@example.com</span>
                    ))}
                  </details>
                ) : (
                  <span>
                    Forgot your password? Contact the care team by phone for
                    help.
                  </span>
                )}
                <span>
                  Track a request immediately with your private booking code.
                </span>
              </form>
            )}
          </fieldset>
        </dialog>
      )}
    </div>
  );
}
root.render(<App />);
