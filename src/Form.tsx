import { organizer } from "./organizer";
import { useEffect, useRef, useState } from "react";
import {
  clean,
  keys,
  choices,
  limits,
  labels,
  required,
  validate,
  receipt,
  type Row,
  type Entry,
} from "./model";
import { Dialog } from "./Dialog";
import { db } from "./db";
export function Summary({ value }: { value: Entry }) {
  return (
    <dl>
      {keys.map(
        (k) =>
          value[k] && (
            <div key={k}>
              <dt>{labels[k]}</dt>
              <dd>{value[k]}</dd>
            </div>
          ),
      )}
    </dl>
  );
}
export default function Form({
  row,
  close,
  saved,
}: {
  row?: Row;
  close: () => void;
  saved?: () => void;
}) {
  const [v, set] = useState(() => clean(row || {})),
    [page, step] = useState(0),
    [errors, report] = useState<Partial<Entry>>({}),
    [message, say] = useState(""),
    [busy, lock] = useState(false),
    [id, done] = useState("");
  const form = useRef<HTMLFormElement>(null),
    pending = useRef(false);
  const x = clean(v),
    group = x.participation === "Group";
  const stages = [
    keys.slice(0, 3),
    keys.slice(3, 7),
    ...(group ? [keys.slice(7)] : []),
    [],
  ];
  const fields = stages[page],
    review = !fields.length;
  useEffect(() => {
    form.current
      ?.querySelector<HTMLElement>(
        review || id ? "h2" : "input,select,textarea",
      )
      ?.focus();
  }, [page, id]);
  function dismiss() {
    if (
      !busy &&
      (id ||
        JSON.stringify(v) === JSON.stringify(clean(row || {})) ||
        confirm("Discard your changes?"))
    )
      close();
  }
  async function next() {
    if (pending.current) return;
    say("");
    const problems = Object.fromEntries(
      fields.map((k) => [k, validate(k, x)]).filter((a) => a[1]),
    );
    report(problems);
    if (Object.keys(problems).length) {
      form.current
        ?.querySelector<HTMLElement>(
          '[name="' + Object.keys(problems)[0] + '"]',
        )
        ?.focus();
      return;
    }
    if (!review) {
      set(x);
      step(page + 1);
      return;
    }
    if (!db)
      return say(
        "Registration is unavailable. Supabase configuration is missing.",
      );
    pending.current = true;
    lock(true);
    try {
      if (row) {
        try {
          await organizer("edit", { id: row.id, entry: x });
        } catch (e) {
          throw Error(
            e instanceof Error && e.message === "409"
              ? "This performance already exists."
              : "Update failed. Refresh and check your session.",
          );
        }
        saved?.();
      } else {
        const { data, error } = await db.rpc("submit_endnote", { entry: x });
        done(receipt(data, error?.code));
      }
    } catch (e) {
      say(
        e instanceof Error && !(e instanceof TypeError)
          ? e.message
          : "Please check your connection and retry.",
      );
    } finally {
      pending.current = false;
      lock(false);
    }
  }
  return (
    <Dialog close={dismiss} title="Performance registration">
      <small>{row ? row.registration_id : "Performance registration"}</small>
      <form
        ref={form}
        onSubmit={(e) => {
          e.preventDefault();
          void next();
        }}
      >
        <div key={id || page} className="appear">
          <h2 tabIndex={-1}>
            {id
              ? "Registered"
              : review
                ? "Review your act"
                : ["Participant", "Performance", "Your team"][page]}
          </h2>
          {id ? (
            <>
              <strong role="status">{id}</strong>
              <Summary value={x} />
              <button
                type="button"
                onClick={() =>
                  navigator.clipboard
                    .writeText(id)
                    .then(() => say("Copied"))
                    .catch(() => say("Select the ID to copy it manually."))
                }
              >
                Copy ID
              </button>{" "}
              <button type="button" onClick={() => window.print()}>
                Print
              </button>{" "}
              <button type="button" onClick={close}>
                Done
              </button>
            </>
          ) : (
            <>
              <progress
                aria-label="Progress"
                value={page + 1}
                max={stages.length}
              />{" "}
              {page + 1} / {stages.length}
              {fields.map((k) => {
                const props = {
                  name: k,
                  value: v[k],
                  required: required(k, v),
                  "aria-invalid": !!errors[k],
                  onChange: (e: { target: { value: string } }) => {
                    const value = e.target.value;
                    set({
                      ...v,
                      [k]: value,
                      ...(k === "participation" && value === "Solo"
                        ? { teamName: "", teamMembers: "" }
                        : {}),
                    });
                    report({ ...errors, [k]: "" });
                  },
                };
                return (
                  <label key={k}>
                    {labels[k]} {props.required ? "*" : "(optional)"}
                    {k === "activity" || k === "participation" ? (
                      <select {...props}>
                        <option value="">Choose…</option>
                        {choices[k].map((a) => (
                          <option key={a}>{a}</option>
                        ))}
                      </select>
                    ) : k === "teamMembers" || k === "notes" ? (
                      <textarea
                        {...props}
                        maxLength={limits[k]}
                        placeholder={
                          k === "teamMembers"
                            ? "One name and section per line"
                            : ""
                        }
                      />
                    ) : (
                      <input
                        {...props}
                        type={k === "contact" ? "tel" : "text"}
                        maxLength={limits[k]}
                        placeholder={k === "classSection" ? "12 B" : ""}
                      />
                    )}
                    <span role="alert">{errors[k]}</span>
                  </label>
                );
              })}
              {review && (
                <>
                  <Summary value={x} />
                  <p>
                    Your details are shared with the organizers to coordinate
                    performances and contact you about your act.
                  </p>
                </>
              )}
              {!!page && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    say("");
                    report({});
                    step(page - 1);
                  }}
                >
                  Back
                </button>
              )}{" "}
              <button className="solid" disabled={busy} formNoValidate>
                {busy
                  ? "Saving…"
                  : review
                    ? row
                      ? "Save changes"
                      : "Submit registration"
                    : "Next"}
              </button>
            </>
          )}
        </div>
        <p role="status">{message}</p>
      </form>
    </Dialog>
  );
}
