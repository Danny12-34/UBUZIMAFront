import React, { useState } from "react";
import { F, submit } from "./Forms";
export function LoginSettings({
  auth,
  account,
  own = false,
  recovery = false,
  finish,
}) {
  const [message, set] = useState(""),
    [busy, lock] = useState(false);
  if (!auth) return <p>Local demo login ? {account.email}</p>;
  return (
    <fieldset disabled={busy}>
      {!recovery && <strong>Login email &middot; {account.email}</strong>}
      {(own || recovery) && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const form = e.currentTarget;
            const { password, confirm } = Object.fromEntries(
              new FormData(form),
            );
            if (password !== confirm) return set("Passwords must match.");
            lock(true);
            auth
              .updateUser({ password })
              .then(({ error }) => {
                if (error) throw error;
                form.reset();
                set("Password updated.");
                finish?.();
              })
              .catch((e) => set(e.message))
              .finally(() => lock(false));
          }}
        >
          <F
            type="password"
            label="New password"
            n="password"
            autoComplete="new-password"
            minLength={8}
          />
          <F
            type="password"
            label="Confirm password"
            n="confirm"
            autoComplete="new-password"
            minLength={8}
          />
          <button>Save password</button>
        </form>
      )}
      {message && <div role="status">{message}</div>}
    </fieldset>
  );
}
