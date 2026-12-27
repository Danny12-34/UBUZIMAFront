import { usePagination } from "./Pagination";
import React, { useState } from "react";
import {
  Users,
  UserPlus,
  Search,
  MapPin,
  Pencil,
  Eye,
  CalendarPlus,
  X,
  ArrowDownAZ,
  ArrowUpZA,
} from "lucide-react";
import { Patient } from "./Forms";
import "./patients.css";

export default function Patients({ data, save, book }) {
  const [query, search] = useState(""),
    [relation, filter] = useState(""),
    [reverse, sort] = useState(false),
    [editor, edit] = useState(null);
  const { patients, clients, visits, me } = data;
  const owner = me.role === "owner";
  const accounts = new Map([...clients, me].map((c) => [c.id, c]));
  const counts = new Map();
  for (const v of visits)
    if (v.status === "Completed")
      counts.set(v.patient_id, (counts.get(v.patient_id) || 0) + 1);
  const rows = patients
    .filter(
      (p) =>
        (!relation || p.relationship === relation) &&
        [p.name, p.location, p.relationship, accounts.get(p.client)?.name]
          .join(" ")
          .toLowerCase()
          .includes(query.trim().toLowerCase()),
    )
    .sort((a, b) => a.name.localeCompare(b.name) * (reverse ? -1 : 1));
  const pager = usePagination(rows, "Patients", [query, relation, reverse]);
  const close = () => edit(null);
  const panel = editor && (
    <div className="patientEditor">
      <div className="row">
        <h3>
          {owner
            ? "Patient details"
            : editor.id
              ? "Edit patient"
              : "Add patient"}
        </h3>
        <button className="plain" aria-label="Close form" onClick={close}>
          <X />
        </button>
      </div>
      {owner ? (
        <>
          <dl className="patientFacts">
            {[
              ["Patient", editor.name],
              ["Client", accounts.get(editor.client)?.name ?? "Guest"],
              [
                "Contact phone",
                editor.guest_phone ?? accounts.get(editor.client)?.phone,
              ],
              ["Relationship", editor.relationship],
              ["Birth date", editor.birth],
              ["Gender", editor.details?.gender],
              ["Emergency contact", editor.details?.emergency],
              ["Address", editor.location],
              ["Health information", editor.details?.health],
            ].map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value || "Not provided"}</dd>
              </div>
            ))}
          </dl>
          <button
            type="button"
            style={{ background: "#a32635", color: "white" }}
            onClick={() => {
              if (
                window.confirm(
                  "Delete " +
                    editor.name +
                    " from the patient directory? The record will be archived. Existing bookings and payments will remain available.",
                )
              )
                save("delete-patient", { id: editor.id }, close);
            }}
          >
            Delete patient
          </button>
        </>
      ) : (
        <Patient
          book={book}
          key={editor.id || "new"}
          data={data}
          record={editor}
          save={save}
          done={() => {
            close();
            search("");
            filter("");
          }}
        />
      )}
    </div>
  );
  return (
    <div ref={pager.top} className="directory">
      <div className="row directoryTitle">
        <div>
          <i>
            <Users />
          </i>
          <h2>Registered patients</h2>
          <span>{patients.length}</span>
        </div>
        {!owner && (
          <button onClick={() => edit({})}>
            <UserPlus />
            Add patient
          </button>
        )}
      </div>
      {editor && !editor.id && panel}
      <div className="directoryTools">
        <label>
          <Search />
          <input
            type="search"
            aria-label="Search patients"
            placeholder="Search by name, client or location"
            value={query}
            onChange={(e) => search(e.target.value)}
          />
        </label>
        <select
          aria-label="Filter by relationship"
          value={relation}
          onChange={(e) => filter(e.target.value)}
        >
          <option value="">All relationships</option>
          {[...new Set(patients.map((p) => p.relationship))].sort().map((r) => (
            <option key={r}>{r}</option>
          ))}
        </select>
      </div>
      <table aria-label="Patient directory">
        <thead>
          <tr>
            <th aria-sort={reverse ? "descending" : "ascending"}>
              <button className="plain" onClick={() => sort(!reverse)}>
                Patient {reverse ? <ArrowUpZA /> : <ArrowDownAZ />}
              </button>
            </th>
            <th>Relationship</th>
            <th>Location</th>
            <th>Completed bookings</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {pager.items.map((p) => {
            const client = accounts.get(p.client);
            const initials = p.name
              .trim()
              .split(/\s+/)
              .slice(0, 2)
              .map((n) => n[0])
              .join("")
              .toUpperCase();
            const expanded = editor?.id === p.id;
            return (
              <React.Fragment key={p.id}>
                <tr className="patientRow">
                  <td>
                    <div className="patientName">
                      <i aria-hidden="true">{initials}</i>
                      <div>
                        <strong>{p.name}</strong>
                        <span className="compactMeta">
                          {p.relationship} &middot; {p.location}
                        </span>
                        <span className="compactCount">
                          {counts.get(p.id) || 0} completed{" "}
                          {counts.get(p.id) === 1 ? "booking" : "bookings"}
                        </span>
                        {client && client.name !== p.name && (
                          <span>Client · {client.name}</span>
                        )}
                      </div>
                    </div>
                  </td>
                  <td data-label="Relationship">
                    <span className="kin">{p.relationship}</span>
                  </td>
                  <td data-label="Location">
                    <div className="place">
                      <MapPin />
                      {p.location}
                    </div>
                  </td>
                  <td data-label="Completed bookings">
                    {counts.get(p.id) || 0}
                  </td>
                  <td>
                    <div className="patientActions">
                      <button
                        aria-label={
                          (expanded
                            ? "Close details for "
                            : owner
                              ? "View "
                              : "Edit ") + p.name
                        }
                        aria-expanded={expanded}
                        onClick={() => edit(expanded ? null : p)}
                      >
                        {owner ? <Eye /> : <Pencil />}
                        <span>
                          {expanded ? "Close" : owner ? "View" : "Edit"}
                        </span>
                      </button>
                      {!owner && (
                        <button
                          aria-label={"Book care for " + p.name}
                          onClick={() =>
                            book({ patient_id: p.id, phone: client?.phone })
                          }
                        >
                          <CalendarPlus />
                          <span>Book care</span>
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
                {expanded && (
                  <tr>
                    <td className="editorCell" colSpan={5}>
                      {panel}
                    </td>
                  </tr>
                )}
              </React.Fragment>
            );
          })}
        </tbody>
      </table>
      {!rows.length && (
        <div className="noPatients">
          {patients.length
            ? "No patients match your search."
            : "Add your first patient to get started."}
        </div>
      )}
      {pager.controls}
      {(relation || query) && (
        <div className="directoryFoot" aria-live="polite">
          {owner ? "Matched" : "Showing"} {rows.length} of {patients.length}{" "}
          {patients.length === 1 ? "patient" : "patients"}
          {(relation || query) && (
            <button
              className="plain"
              onClick={() => {
                search("");
                filter("");
              }}
            >
              Clear filters
            </button>
          )}
        </div>
      )}
    </div>
  );
}
