import { useState, useEffect, useRef } from "react";
import { organizer } from "./organizer";
import { choices, date, labels, type Row } from "./model";
import Form, { Summary } from "./Form";
import { Dialog } from "./Dialog";
export default function Admin() {
  const [access, allow] = useState(false),
    [message, say] = useState(""),
    [busy, wait] = useState(false);
  async function logout(reason = "") {
    allow(false);
    say(reason);
    void organizer("logout").catch(() => {});
  }
  useEffect(() => {
    document.title = "Administration · ENDNOTE";
  }, []);
  async function login(f: FormData) {
    wait(true);
    say("");
    try {
      await organizer("login", String(f.get("password")));
      allow(true);
    } catch (e) {
      const code = e instanceof Error ? e.message : "";
      say(
        code === "401"
          ? "Incorrect password."
          : code === "429"
            ? "Too many attempts. Try again in five minutes."
            : "Sign-in unavailable. Check your connection and try again.",
      );
    } finally {
      wait(false);
    }
  }
  return (
    <main className="admin">
      <a href="/">← ENDNOTE 2026</a>
      {access ? (
        <Dashboard logout={logout} />
      ) : (
        <form
          className="login"
          onSubmit={(e) => {
            e.preventDefault();
            void login(new FormData(e.currentTarget));
          }}
        >
          <h1>Organizer sign-in</h1>
          <label>
            Password
            <input
              name="password"
              required
              type="password"
              autoComplete="current-password"
            />
          </label>
          <button disabled={busy}>Sign in</button>
          <p role="alert">{message}</p>{" "}
        </form>
      )}
    </main>
  );
}
const columns = [
  "registration_id",
  "participantName",
  "classSection",
  "activity",
  "participation",
  "teamName",
  "contact",
  "created_at",
] as const;
type Column = (typeof columns)[number];
function Dashboard({ logout }: { logout: (reason?: string) => void }) {
  const [rows, set] = useState<Row[]>([]),
    [status, say] = useState(""),
    [busy, wait] = useState(false),
    [updated, stamp] = useState(""),
    [query, search] = useState(""),
    [filters, filter] = useState(["", "", ""]),
    [sort, order] = useState<Column>("created_at"),
    [dir, flip] = useState(-1),
    [page, go] = useState(0),
    [row, show] = useState<Row>(),
    [edit, change] = useState(false),
    [problem, fail] = useState("");
  const running = useRef(false);
  async function refresh(message = "") {
    if (running.current) return;
    running.current = true;
    wait(true);
    try {
      const list: Row[] = [];
      for (;;) {
        const data: Row[] = await organizer("list", { offset: list.length });
        list.push(...data);
        if (data.length < 500) break;
      }
      set(list);
      stamp(date(new Date().toISOString()));
      say(message);
    } catch (e) {
      if (e instanceof Error && e.message === "401")
        return logout("Session expired.");
      say("Refresh failed. Check your connection and retry.");
    } finally {
      running.current = false;
      wait(false);
    }
  }
  useEffect(() => {
    void refresh();
    const timer = setInterval(() => {
      if (!document.hidden && !document.querySelector("dialog")) void refresh();
    }, 60000);
    const expiry = window.setTimeout(() => logout("Session expired."), 1800000);
    return () => {
      clearInterval(timer);
      clearTimeout(expiry);
    };
  }, []);
  const tests = (r: Row) => [
    r.classSection.slice(0, 2),
    r.activity,
    r.participation,
  ];
  const found = rows
    .filter(
      (r) =>
        filters.every((v, i) => !v || tests(r)[i] === v) &&
        columns.some((k) => r[k]?.toLowerCase().includes(query.toLowerCase())),
    )
    .sort(
      (a, b) =>
        dir *
        String(a[sort] || "").localeCompare(String(b[sort] || ""), "en", {
          numeric: true,
        }),
    );
  const current = Math.min(page, Math.max(0, Math.ceil(found.length / 15) - 1));
  async function remove(r: Row) {
    if (
      !confirm(
        "Delete " +
          r.registration_id +
          " for " +
          r.participantName +
          " permanently?",
      )
    )
      return;
    wait(true);
    try {
      await organizer("delete", { id: r.id });
      show(undefined);
      set(rows.filter((a) => a.id !== r.id));
      await refresh("Registration deleted.");
    } catch {
      fail("Deletion unconfirmed. Refresh before retrying.");
    } finally {
      wait(false);
    }
  }
  const days = [...new Set(rows.map((r) => date(r.created_at, "date")))].slice(
    -7,
  );
  return (
    <>
      <h1>Performances</h1>
      <button onClick={() => logout()}>Sign out</button>{" "}
      <button disabled={busy} onClick={() => refresh()}>
        {busy ? "Refreshing…" : "Refresh"}
      </button>{" "}
      {updated && "Updated " + updated}
      <p role="status">{status}</p>
      <div className="stats">
        {[
          "Total",
          "11",
          "12",
          ...choices.participation,
          ...choices.activity,
        ].map((s, i) => (
          <div key={s}>
            {i === 1 || i === 2 ? "Class " : ""}
            {s}
            <b>{rows.filter((r) => !i || tests(r).includes(s)).length}</b>
          </div>
        ))}
      </div>
      {days.length > 1 && (
        <details>
          <summary>Recent daily totals</summary>
          {days.map((d) => (
            <p key={d}>
              {d} ·{" "}
              {rows.filter((r) => date(r.created_at, "date") === d).length}
            </p>
          ))}
        </details>
      )}
      <p>
        Latest registrations ·{" "}
        {rows
          .slice(-3)
          .reverse()
          .map((r) => r.registration_id)
          .join(" · ") || "None"}
      </p>
      <div className="filters">
        <input
          aria-label="Search"
          placeholder="Search registrations"
          value={query}
          onChange={(e) => {
            search(e.target.value);
            go(0);
          }}
        />
        {[["11", "12"], choices.activity, choices.participation].map(
          (opts, i) => (
            <select
              key={i}
              aria-label={["Class", "Activity", "Participation"][i]}
              value={filters[i]}
              onChange={(e) => {
                filter(filters.map((v, j) => (i === j ? e.target.value : v)));
                go(0);
              }}
            >
              <option value="">
                All {["classes", "activities", "types"][i]}
              </option>
              {opts.map((o) => (
                <option key={o}>{o}</option>
              ))}
            </select>
          ),
        )}
        <button
          onClick={() => {
            search("");
            filter(["", "", ""]);
            go(0);
          }}
        >
          Clear filters
        </button>
        <button onClick={() => print()}>Print filtered list</button>
      </div>
      <h3>{found.length} records</h3>
      <div className="scroll">
        <table>
          <thead>
            <tr>
              {columns.map((k) => (
                <th key={k}>
                  <button
                    onClick={() => {
                      order(k);
                      flip(sort === k ? -dir : 1);
                    }}
                  >
                    {k === "created_at"
                      ? "Submitted"
                      : k === "registration_id"
                        ? "ID"
                        : labels[k]}{" "}
                    {sort === k ? (dir === 1 ? "↑" : "↓") : ""}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {found.map((r, i) => (
              <tr
                key={r.id}
                className={Math.floor(i / 15) !== current ? "printOnly" : ""}
              >
                {columns.map((k) => (
                  <td key={k}>
                    {k === "registration_id" ? (
                      <button
                        onClick={() => {
                          show(r);
                          fail("");
                        }}
                      >
                        {r[k]}
                      </button>
                    ) : k === "created_at" ? (
                      date(r[k])
                    ) : (
                      r[k] || "—"
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!found.length && (
        <p>{busy ? "Loading records…" : "No matching registrations."}</p>
      )}
      {found.length > 15 && (
        <>
          <button disabled={!current} onClick={() => go(current - 1)}>
            Previous
          </button>{" "}
          {current + 1}{" "}
          <button
            disabled={(current + 1) * 15 >= found.length}
            onClick={() => go(current + 1)}
          >
            Next
          </button>
        </>
      )}
      {row &&
        (edit ? (
          <Form
            row={row}
            close={() => change(false)}
            saved={() => {
              change(false);
              show(undefined);
              void refresh("Changes saved.");
            }}
          />
        ) : (
          <Dialog title="Registration details" close={() => show(undefined)}>
            <h2>{row.registration_id}</h2>
            {date(row.created_at)}
            <Summary value={row} />
            <button disabled={busy} onClick={() => change(true)}>
              Edit
            </button>{" "}
            <button disabled={busy} onClick={() => remove(row)}>
              Delete
            </button>
            <p role="alert">{problem}</p>
          </Dialog>
        ))}
    </>
  );
}

