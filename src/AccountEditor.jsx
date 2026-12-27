import React, { useState } from "react";
import { F, submit } from "./Forms";
import { LoginSettings } from "./LoginSettings";

export default function AccountEditor({ account: c, data, write, auth }) {
  const own = data.me.id === c.id;
  const [role, setRole] = useState(c.role);
  const [message, setMessage] = useState("");
  function profile(b) {
    const suspended = b.access === "paused";
    if (
      role !== c.role &&
      !window.confirm(
        role === "owner"
          ? "Give " +
              c.email +
              " full Owner access to all clients, bookings, payments and accounts?"
          : "Remove Owner permissions from " + c.email + "?",
      )
    )
      return;
    if (
      suspended &&
      !c.suspended &&
      !window.confirm("Deactivate portal access for " + c.email + "?")
    )
      return;
    write("account", {
      id: c.id,
      name: b.name,
      phone: b.phone,
      role,
      suspended,
    });
  }
  function credentials(b) {
    setMessage("");
    const email = b.email.trim().toLowerCase();
    if (b.password !== b.confirm) return setMessage("Passwords must match.");
    if (!b.password && email === c.email.toLowerCase())
      return setMessage("Enter a new email or password.");
    if (
      !window.confirm(
        "Change sign-in details for " +
          c.email +
          "? Check that the email belongs to this account.",
      )
    )
      return;
    write(
      "login-details",
      {
        id: c.id,
        ...(email !== c.email.toLowerCase() ? { email } : {}),
        ...(b.password ? { password: b.password } : {}),
        ...(b.verifiedOffline ? {verifiedOffline:true} : {}),
      },
      () => setMessage("Login updated."),
    );
  }
  return (
    <article>
      <h3>Edit account</h3>
      <span>Account ID · {c.id}</span>
      <form onSubmit={submit(profile)}>
        <div className="pair">
          <F label="Full name" n="name" value={c.name} />
          <F label="Phone" n="phone" type="tel" optional value={c.phone} />
        </div>
        <div className="pair">
          <F
            n="role"
            label="Role"
            options={[
              { id: "owner", name: "Owner" },
              { id: "client", name: "Client" },
            ]}
            value={c.role}
            disabled={own}
            onChange={(e) => setRole(e.target.value)}
          />
          <F
            key={role}
            n="access"
            label="Portal access"
            options={[
              { id: "active", name: "Active" },
              { id: "paused", name: "Inactive" },
            ]}
            value={role === "client" && c.suspended ? "paused" : "active"}
            disabled={own || role === "owner"}
          />
        </div>
        {own && <span>Your own Owner access is protected.</span>}
        <button>Save account</button>
      </form>
      <h3>Login details</h3>
      {((!auth && own) || c.role === "client") &&
        (data.canInvite ? (
          <form
            onSubmit={(e) => {
              const form = e.currentTarget;
              submit((b) => {
                credentials(b);
                form.elements.password.value = "";
                form.elements.confirm.value = "";
              })(e);
            }}
          >
            <F
              label="Login email"
              type="email"
              n="email"
              readOnly={!!auth}
              value={c.email}
              autoComplete="off"
            />
            {auth && !c.verified && (
              <label><input type="checkbox" name="verifiedOffline" required /> I verified the client's identity and ownership of this address offline.</label>
            )}
            <div className="pair">
              {["password", "confirm"].map((n) => (
                <F
                  key={n}
                  n={n}
                  label={n === "password" ? "New password" : "Confirm password"}
                  type="password"
                  autoComplete="new-password"
                  optional
                  minLength={8}
                  maxLength={128}
                />
              ))}
            </div>
            <span>
              Leave both password fields empty to keep the current password.
            </span>
            {message && <span role="status">{message}</span>}
            <button>Save login details</button>
          </form>
        ) : (
          <p>Direct login edits require the server’s Supabase secret key.</p>
        ))}
      {!own && c.role === "client" && (
        <details>
          <summary>Delete account</summary>
          <p>Deletion removes this account from the portal and keeps its booking and payment history. To allow reactivation, set portal access to Inactive instead.</p>
          <button
            type="button"
            style={{ background: "#a32635", color: "white" }}
            onClick={() => {
              if (window.confirm("Delete the portal account for " + c.email + "? You cannot undo this in the portal.")) {
                write("delete-account", { id: c.id });
              }
            }}
          >
            Delete account
          </button>
        </details>
      )}
      {auth && <LoginSettings auth={auth} account={c} own={own} />}
    </article>
  );
}
