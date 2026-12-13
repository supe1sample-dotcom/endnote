import { lazy, Suspense, useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  CalendarDays,
  Clock,
  MapPin,
  School,
  ArrowUpRight,
  ArrowDown,
  Menu,
} from "lucide-react";
import { event as e, left, date } from "./model";
import { Dialog } from "./Dialog";
import { gallery } from "./gallery";
import "@fontsource/cormorant-garamond/latin-400.css";
import "@fontsource/cormorant-garamond/latin-400-italic.css";
import "@fontsource/manrope/latin-500.css";
import "./style.css";
const Form = lazy(() => import("./Form")),
  Admin = lazy(() => import("./Admin"));
const links = [
  "Home",
  "About",
  "Event",
  "Dress Code",
  "Artists & Partners",
  "Gallery",
];
const ids = ["home", "about", "event", "dress", "artists", "gallery"];
const day = date(e.start, "date"),
  time = date(e.start, "time"),
  maps =
    "https://www.google.com/maps/search/?api=1&query=" +
    encodeURIComponent(e.venue);
const logo = (
  <img
    className="seal"
    width="150"
    height="150"
    src="/branding/logo.png"
    alt="ENDNOTE 2026 Farewell"
  />
);
const faq = [
  ["When is ENDNOTE 2026?", day + " at " + time],
  ["Where will the farewell take place?", e.venue],
  [
    "What should Class 11 wear?",
    "Boys wear suits and girls wear one-piece dresses.",
  ],
  [
    "What should Class 12 wear?",
    "Boys wear suits and girls wear evening gowns.",
  ],
  ["Who is the DJ artist?", e.dj],
  ["Who is the official photography partner?", e.photo],
  [
    "How do I register a performance?",
    "Choose Register, enter your details and review your act. Save your registration ID after submitting.",
  ],
  ["Where can I find official updates?", "Follow @endnote_2026 on Instagram."],
];
function Countdown() {
  const [t, set] = useState(Date.now);
  useEffect(() => {
    const n = setInterval(() => set(Date.now()), 1000);
    return () => clearInterval(n);
  }, []);
  return (
    <div className="counter">
      {t >= Date.parse(e.start) ? (
        <h2>ENDNOTE 2026 has arrived.</h2>
      ) : (
        left(t).map((x, i) => (
          <div key={i}>
            <b className="appear" key={x}>
              {String(x).padStart(2, "0")}
            </b>
            <small>{["Days", "Hours", "Minutes", "Seconds"][i]}</small>
          </div>
        ))
      )}
    </div>
  );
}
function Photo({ name, alt }: { name: string; alt: string }) {
  return (
    <figure>
      <img
        width={name.startsWith("dress") ? 617 : 758}
        height={name === "venue" ? 427 : name.startsWith("dress") ? 617 : 502}
        loading="lazy"
        src={"/images/" + name + ".webp"}
        srcSet={
          "/images/" + name + "-sm.webp 360w, /images/" + name + ".webp 760w"
        }
        sizes={
          name.startsWith("dress")
            ? "(max-width:700px) 45vw, 24vw"
            : "(max-width:700px) 90vw, 46vw"
        }
        alt={alt}
      />
    </figure>
  );
}
function Gallery() {
  const [i, select] = useState(-1),
    start = useRef(0);
  function move(d: number) {
    select((i + d + gallery.length) % gallery.length);
  }
  return (
    <section
      id="gallery"
      onKeyDown={(ev) => {
        if (i < 0) return;
        if (ev.key === "ArrowLeft") move(-1);
        if (ev.key === "ArrowRight") move(1);
      }}
    >
      <small>05 / Gallery</small>
      {!gallery.length ? (
        <h2>
          The memories are yet
          <br /> <em>to be captured.</em>
        </h2>
      ) : (
        <div className="masonry">
          {gallery.map((p, j) => (
            <button key={p.file} onClick={() => select(j)}>
              <img
                loading="lazy"
                src={"/images/gallery/" + p.file}
                alt={p.caption}
              />
            </button>
          ))}
        </div>
      )}
      {i >= 0 && (
        <Dialog title="Gallery" close={() => select(-1)}>
          <div
            tabIndex={0}
            ref={(n) => {
              n?.focus();
            }}
            onTouchStart={(ev) => (start.current = ev.touches[0].clientX)}
            onTouchEnd={(ev) => {
              const delta = start.current - ev.changedTouches[0].clientX;
              if (Math.abs(delta) > 45) move(Math.sign(delta));
            }}
          >
            <img
              key={i}
              src={"/images/gallery/" + gallery[i].file}
              alt={gallery[i].caption}
            />
            <p>
              {gallery[i].caption} · {i + 1} / {gallery.length}
            </p>
            <button onClick={() => move(-1)}>Previous</button>{" "}
            <button onClick={() => move(1)}>Next</button>
          </div>
        </Dialog>
      )}
    </section>
  );
}
function motion() {
  const nodes = document.querySelectorAll("section,footer");
  const io = new IntersectionObserver((entries) =>
    entries.forEach((a) => {
      if (a.isIntersecting) a.target.classList.add("shown");
    }),
  );
  nodes.forEach((n) => io.observe(n));
  const cursor = document.querySelector<HTMLElement>(".cursor")!;
  function pointer(ev: PointerEvent) {
    if (
      !matchMedia("(pointer:fine) and (prefers-reduced-motion:no-preference)")
        .matches
    )
      return;
    const target = (ev.target as Element).closest("button,a,summary");
    cursor.style.transform =
      "translate(" +
      ev.clientX +
      "px," +
      ev.clientY +
      "px) scale(" +
      (target ? 1.8 : 1) +
      ")";
  }
  window.addEventListener("pointermove", pointer);
  return () => {
    io.disconnect();
    window.removeEventListener("pointermove", pointer);
  };
}
function Home() {
  const [passes, setPasses] = useState(false);
  const passButton = (
    <button
      className="passButton"
      aria-haspopup="dialog"
      onClick={() => setPasses(true)}
    >
      Get Your Passes
    </button>
  );
  const [menu, toggle] = useState(false),
    [open, register] = useState(false),
    [active, mark] = useState(0),
    [intro, reveal] = useState(() => {
      try {
        return (
          !location.hash &&
          !sessionStorage.seen &&
          !matchMedia("(prefers-reduced-motion:reduce)").matches
        );
      } catch {
        return false;
      }
    });
  useEffect(motion, []);
  useEffect(() => {
    try {
      sessionStorage.seen = "1";
    } catch {
      /* private storage unavailable */
    }
    const timer = setTimeout(() => reveal(false), 2700);
    const sections = ids.map((id) => document.getElementById(id)!);
    function scroll() {
      mark(
        Math.max(
          0,
          sections.findLastIndex(
            (n) => n.getBoundingClientRect().top < innerHeight * 0.4,
          ),
        ),
      );
      document.querySelector("header")?.classList.toggle("glass", scrollY > 50);
    }
    scroll();
    window.addEventListener("scroll", scroll, { passive: true });
    return () => {
      clearTimeout(timer);
      window.removeEventListener("scroll", scroll);
    };
  }, []);
  const nav = links.map((label, i) => (
    <a
      href={"#" + ids[i]}
      key={label}
      aria-current={active === i ? "location" : undefined}
      onClick={() => toggle(false)}
    >
      {label}
    </a>
  ));
  function launch() {
    toggle(false);
    register(true);
  }
  return (
    <>
      <script type="application/ld+json">
        {JSON.stringify({
          "@context": "https://schema.org",
          "@type": "Event",
          name: e.name + " " + e.year,
          startDate: e.start,
          location: { "@type": "Place", name: e.venue },
          performer: { "@type": "Person", name: e.dj },
        })}
      </script>
      {intro && (
        <aside>
          {logo}
          <small>✧　 2 0 2 6　 ✧</small>
          <button onClick={() => reveal(false)}>Skip intro</button>
        </aside>
      )}
      <div inert={intro}>
        <header>
          <a href="#home">{logo}</a>
          <nav>{nav}</nav>
          {passButton}
          <button onClick={launch}>
            Register <ArrowUpRight />
          </button>
          <button
            className="hamb"
            aria-label="Open menu"
            aria-expanded={menu}
            onClick={(ev) => {
              ev.currentTarget.focus();
              toggle(true);
            }}
          >
            <Menu />
          </button>
        </header>
        {menu && (
          <Dialog title="Navigation" close={() => toggle(false)}>
            <nav>{nav}</nav>
          </Dialog>
        )}
        <main>
          <div id="home" className={intro ? "" : "ready"}>
            <picture>
              <source
                media="(max-aspect-ratio:4/5)"
                srcSet="/images/hero-mobile.webp"
              />
              <img
                fetchPriority="high"
                src="/images/hero-desktop.webp"
                alt=""
              />
            </picture>
            <div className="title">
              <small>{e.school}　 •　 School Farewell</small>
              <h1>
                {e.name}
                <span>{e.year}</span>
              </h1>
              <em>Every ending deserves a beautiful beginning.</em>
              <p>
                {day.split(", ")[1]} <i /> {time} <i /> {e.venue}
              </p>
              <div className="actions">
                <button className="solid" onClick={launch}>
                  Register Your Performance <ArrowUpRight />
                </button>
                {passButton}
                <a href="#event">
                  Explore the Event <ArrowDown />
                </a>
              </div>
            </div>
            <a className="down" href="#about">
              Scroll <ArrowDown />
            </a>
          </div>
          <Countdown />
          <section id="about" className="split">
            <Photo
              name="farewell-memories"
              alt="Illustration of friends together at a ballroom farewell"
            />
            <div>
              <small>01 / About</small>
              <h2>
                One last roll call.
                <br />
                <em>One more story.</em>
              </h2>
              <p>
                Years from now, a song will bring back the whole classroom. The
                borrowed pens, the jokes only your bench understood, the friends
                who waited at the gate.
              </p>
              <p>
                On 21 December, we’re bringing KPS Nehru Nagar together to
                celebrate the people behind those memories.
              </p>
            </div>
          </section>
          <section id="event">
            <div className="paper">
              <small>02 / The invitation</small>
              <h2>
                Join us at <em>{e.venue}</em>
              </h2>
              <div className="facts">
                <span>
                  <CalendarDays />
                  {day}
                </span>
                <span>
                  <Clock />
                  {time}
                </span>
                <span>
                  <MapPin />
                  {e.venue}
                </span>
                <span>
                  <School />
                  {e.school}
                </span>
              </div>
              {passButton}{" "}
              <a className="btn" href={maps}>
                Search Maps by name ↗
              </a>
            </div>
          </section>
          <section id="dress">
            <small>03 / Dress code</small>
            <h2>
              Dressed for the <em>final chapter</em>
            </h2>
            <div className="looks">
              {["Suit", "One-piece dress", "Suit", "Evening gown"].map(
                (outfit, i) => {
                  const cat = i % 2 ? "Girls" : "Boys";
                  return (
                    <div key={i}>
                      <Photo
                        name={
                          "dress-class" +
                          (i < 2 ? 11 : 12) +
                          "-" +
                          cat.toLowerCase()
                        }
                        alt={outfit + " inspiration"}
                      />
                      <small>
                        Class {i < 2 ? "XI" : "XII"} · {cat}
                      </small>
                      <h3>{outfit}</h3>
                    </div>
                  );
                },
              )}
            </div>
            <p>AI styling illustrations. Colours are for inspiration.</p>
          </section>
          <section id="artists">
            <div className="stage">
              <Photo
                name="dj-atmosphere"
                alt="Illustrative blue stage lighting and DJ decks"
              />
              <div>
                <small>04 / Official DJ Artist</small>
                <h2>{e.dj}</h2>
                <div className="wave">
                  {Array.from({ length: 31 }, (_, i) => (
                    <i key={i} style={{ animationDelay: -i * 0.34 + "s" }} />
                  ))}
                </div>
              </div>
            </div>
            <div className="split">
              <div>
                <small>Official Photography Partner</small>
                <h2>{e.photo}</h2>
                <p>
                  From the first group portrait to the last frame on the dance
                  floor.
                </p>
              </div>
              <Photo
                name="photography-atmosphere"
                alt="Illustrative still life with camera and prints"
              />
            </div>
          </section>
          <Gallery />
          <section className="split venue">
            <Photo name="venue" alt="Roman Park entrance and lawn at dusk" />
            <div>
              <small>06 / Venue</small>
              <h2>{e.venue}</h2>
              <p>
                {day}
                <br />
                {time}
              </p>
              <a className="btn" href={maps}>
                Search Google Maps by name ↗
              </a>
            </div>
          </section>
          <section className="split">
            <h2>
              Frequently asked <em>questions</em>
            </h2>
            <div>
              {faq.map(([q, a]) => (
                <details key={q}>
                  <summary>{q}</summary>
                  <p>{a}</p>
                </details>
              ))}
            </div>
          </section>
        </main>
        <footer>
          {logo}
          <h2>
            Some chapters end.
            <br />
            <em>Some memories never do.</em>
          </h2>
          <a className="btn" href={e.instagram}>
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <rect x="2" y="2" width="20" height="20" rx="6" />
              <circle cx="12" cy="12" r="5" />
              <circle cx="18" cy="6" r="1" />
            </svg>
            Follow @endnote_2026 ↗
          </a>
          <nav>{nav}</nav>
          <p>
            © ENDNOTE 2026 · {e.school} · {day} · {e.venue}
            <br />
            Official photography partner · {e.photo}
          </p>
          <p>
            The venue photograph was supplied by the organizers. Other scenes
            are AI illustrations.
          </p>
          <a href="#home">Back to top ↑</a>
        </footer>
        {passes && <Pass close={() => setPasses(false)} />}
        {open && (
          <Suspense fallback={<p role="status">Opening registration…</p>}>
            <Form close={() => register(false)} />
          </Suspense>
        )}
        <div className="cursor" aria-hidden="true" />
      </div>
    </>
  );
}
document.addEventListener(
  "error",
  (ev) => {
    if (ev.target instanceof HTMLImageElement)
      ev.target.classList.add("missing");
  },
  true,
);
createRoot(document.getElementById("root")!).render(
  location.pathname === "/" ? (
    <Home />
  ) : /^\/admin\/?$/.test(location.pathname) ? (
    <Suspense fallback="Loading…">
      <Admin />
    </Suspense>
  ) : (
    <main className="admin">
      <h1>Page not found</h1>
      <a href="/">Return home</a>
    </main>
  ),
);
function Pass({ close }: { close: () => void }) {
  const [feedback, say] = useState("");
  const handle = "@" + e.instagram.split("/").filter(Boolean).at(-1);
  async function copy() {
    try {
      await navigator.clipboard.writeText(handle);
      say("Username copied");
    } catch {
      say("Select and copy " + handle + " manually.");
    }
  }
  return (
    <Dialog title="Get Your Pass" close={close}>
      <div className="ticket">
        {[0, 1, 2, 3].map((i) => (
          <svg
            aria-hidden="true"
            key={i}
            viewBox="0 0 70 70"
            fill="none"
            stroke="currentColor"
          >
            <path d="M4 64V4H64M10 55Q6 12 36 10Q54 9 40 18Q26 24 17 17Q24 26 18 40Q9 54 10 36Q12 6 55 10M20 20L33 33" />
            <path
              fill="currentColor"
              d="M29 29Q31 40 42 42Q40 31 29 29M6 6L12 9L9 12Z"
            />
          </svg>
        ))}
        <small>Get Your Pass</small>
        <h2>{e.name}</h2>
        <div className="year">✧　{e.year}　✧</div>
        <p>{e.school} · Farewell</p>
        <div className="tear" />
        <h3>{day}</h3>
        <p>
          {time}　·　{e.venue}
        </p>
        <a
          className="btn solid"
          href={e.instagram}
          target="_blank"
          rel="noopener noreferrer"
        >
          Message on Instagram ↗
        </a>
        <button onClick={copy}>Copy username · {handle}</button>
        <div role="status">{feedback}</div>
        <p>
          Open the profile and tap Message to request a pass. Only the
          organizers can confirm entry.
        </p>
      </div>
    </Dialog>
  );
}


