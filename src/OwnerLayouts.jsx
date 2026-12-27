import React, { useRef, useState } from "react";
import { PanelsTopLeft, Check, X } from "lucide-react";


const choices = [
  ["classic", "Classic", "Full sidebar and spacious cards"],
  ["horizon", "Horizon", "Top navigation and wide tables"],
  ["focus", "Focus", "Slim sidebar and compact summaries"],
];

export function usePortalLayout(id, role) {
  const key = "ubuzima." + role + ".layout." + id;
  const [layout, setLayout] = useState(() => {
    try {
      const value = localStorage.getItem(key);
      if (choices.some(([name]) => name === value)) return value;
    } catch {
      // Keep the picker usable when browser storage is disabled.
    }
    return "classic";
  });
  return [
    layout,
    (name) => {
      setLayout(name);
      try {
        localStorage.setItem(key, name);
      } catch {
        // The selection still applies for this session.
      }
    },
  ];
}

export function LayoutPicker({ layout, select }) {
  const panel = useRef(null);
  return (
    <>
      <button
        type="button"
        className="plain layoutTrigger"
        aria-label="Change layout"
        aria-haspopup="dialog"
        title="Change layout"
        onClick={() => panel.current.showModal()}
      >
        <PanelsTopLeft />
        <span>Layout</span>
      </button>
      <dialog
        ref={panel}
        className="layoutDialog"
        aria-labelledby="layoutTitle"
        onClick={(e) => {
          if (e.target === panel.current) panel.current.close();
        }}
      >
        <div className="layoutContent">
          <div className="row">
            <h2 id="layoutTitle">Choose a layout</h2>
            <button
              className="plain"
              aria-label="Close layout picker"
              onClick={() => panel.current.close()}
            >
              <X />
            </button>
          </div>
          <p>
            Applies to every portal page on this device. On small screens,
            navigation folds into the Menu.
          </p>
          <div className="layoutOptions">
            {choices.map(([name, title, description]) => (
              <button
                type="button"
                key={name}
                aria-pressed={layout === name}
                onClick={() => {
                  select(name);
                  panel.current.close();
                }}
              >
                <div className={"layoutSketch " + name} aria-hidden="true">
                  <div />
                  <div />
                  <div />
                  <div />
                  <div />
                  <div />
                </div>
                <strong>
                  {title}
                  {layout === name && <Check />}
                </strong>
                <span>{description}</span>
              </button>
            ))}
          </div>
        </div>
      </dialog>
    </>
  );
}
