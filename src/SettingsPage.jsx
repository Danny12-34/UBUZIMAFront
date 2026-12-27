import React, { useState } from "react";
import {
  ClipboardList,
  Building2,
  HeartPulse,
  UserRound,
  KeyRound,
} from "lucide-react";
import { LoginSettings } from "./LoginSettings";
import { F, submit, cash } from "./Forms";
import "./settings.css";
const instructions = [
  [
    "registration",
    "Patient registration",
    "What should clients prepare before adding a patient?",
  ],
  [
    "booking",
    "Requesting care",
    "Explain lead times, availability and the information you need.",
  ],
  [
    "preparation",
    "Preparing for care",
    "Shown with confirmed bookings.",
  ],
  ["payment", "Payment", "Shown with quotations and invoices."],
];
export default function SettingsPage({ auth, data, form, write }) {
  const { company, services, me } = data,
    owner = me.role === "owner";
  const [section, select] = useState(owner ? "Instructions" : "Profile");
  const sections = [
    ...(owner
      ? [
          ["Instructions", ClipboardList],
          ["Services", HeartPulse],
          ["Company", Building2],
        ]
      : []),
    ["Profile", UserRound],
    ["Login", KeyRound],
  ];
  return (
    <div className="preferences">
      <div className="preferencesNav">
        {sections.map(([name, Icon]) => (
          <button
            key={name}
            aria-pressed={section === name}
            onClick={() => select(name)}
          >
            <Icon />
            {name}
          </button>
        ))}
      </div>
      <div className="preferencesBody">
        <h2>{section}</h2>
        {owner && section === "Instructions" && (
          <>
            <p>
              Write the guidance clients see at each step. Leave a field blank
              to hide it. These messages are shared with all clients.
            </p>
            <form onSubmit={submit((b) => write("instructions", b))}>
              <div className="instructionGrid">
                {instructions.map(([key, label, hint], i) => (
                  <div key={key}>
                    <b>0{i + 1}</b>
                    <F
                      n={key}
                      label={label}
                      type="area"
                      optional
                      rows={5}
                      placeholder={hint}
                      value={company.instructions?.[key]}
                    />
                  </div>
                ))}
              </div>
              <button>Save instructions</button>
            </form>
          </>
        )}
        {owner && section === "Services" && (
          <>
            <p>
              Manage the service descriptions and guide prices displayed during
              booking.
            </p>
            {services.map((s) => (
              <details key={s.name}>
                <summary>
                  {s.name} ·{" "}
                  {s.price == null ? "Price on request" : cash(s.price)}
                </summary>
                {form(
                  "service",
                  [
                    ["description", "Description", "area"],
                    ["price", "Guide price in RWF", "number"],
                  ],
                  s,
                )}
              </details>
            ))}
          </>
        )}
        {owner &&
          section === "Company" &&
          form(
            "company",
            [
              ["phone", "WhatsApp / Call"],
              ["extra", "Additional phone"],
              ["email", "Email", "email"],
              ["mission", "Mission", "area"],
            ],
            company,
          )}
        {section === "Profile" &&
          form(
            "profile",
            [
              ["name", "Name"],
              ["phone", "Phone", "tel"],
            ],
            me,
          )}
        {section === "Login" && <LoginSettings auth={auth} account={me} own />}
      </div>
    </div>
  );
}
