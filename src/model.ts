export const event = {
  name: "ENDNOTE",
  year: "2026",
  school: "KPS Nehru Nagar",
  venue: "Roman Park",
  start: "2026-12-21T11:00:00+05:30",
  zone: "Asia/Kolkata",
  dj: "Ropy Planer",
  photo: "The Portrait House",
  instagram: "https://www.instagram.com/endnote_2026/",
};
export function date(value: string, mode: "date" | "time" | "both" = "both") {
  return (
    new Date(value)
      .toLocaleString("en-GB", {
        timeZone: event.zone,
        ...(mode !== "time" ? { dateStyle: "full" } : {}),
        ...(mode !== "date" ? { timeStyle: "short", hour12: true } : {}),
      })
      .replace("am", "AM")
      .replace("pm", "PM") + (mode === "date" ? "" : " IST")
  );
}
export function left(now: number) {
  const t = Math.max(0, Math.ceil((Date.parse(event.start) - now) / 1000));
  return [
    Math.floor(t / 86400),
    Math.floor(t / 3600) % 24,
    Math.floor(t / 60) % 60,
    t % 60,
  ];
}
export const labels = {
  participantName: "Participant name",
  classSection: "Class and section",
  contact: "Contact number",
  activity: "Activity",
  participation: "Participation",
  actDescription: "Act description",
  notes: "Additional notes",
  teamName: "Team name",
  teamMembers: "Team members",
};
export type Key = keyof typeof labels;
export type Entry = Record<Key, string>;
export type Row = Entry & {
  registration_id: string;
  created_at: string;
  id: string;
  registration_number: number;
};
export const keys = Object.keys(labels) as Key[];
export const choices = {
  activity: ["Dance", "Singing", "Other act"],
  participation: ["Solo", "Group"],
};
export const limits: EntryLimits = {
  participantName: 80,
  classSection: 13,
  contact: 18,
  activity: 40,
  participation: 10,
  actDescription: 120,
  notes: 400,
  teamName: 80,
  teamMembers: 600,
};
type EntryLimits = Record<Key, number>;
export const clean = (v: Partial<Entry>) => {
  const x = Object.fromEntries(
    keys.map((k) => [k, v[k]?.trim() || ""]),
  ) as Entry;
  x.contact = x.contact.replace(/[ ()-]/g, "").replace(/^\+91/, "");
  x.classSection = x.classSection.toUpperCase().replace(/^(11|12)[ -]*/, "$1 ");
  if (x.participation !== "Group") x.teamName = x.teamMembers = "";
  return x;
};
export function required(k: Key, x: Entry) {
  return (
    k !== "notes" &&
    (k !== "actDescription" || x.activity === "Other act") &&
    (!k.startsWith("team") || x.participation === "Group")
  );
}
export function validate(k: Key, x: Entry) {
  const v = x[k];
  if (!v) return required(k, x) ? labels[k] + " is required" : "";
  if (v.length > limits[k]) return "Please shorten this field";
  if (k === "contact" && !/^[6-9]\d{9}$/.test(v))
    return "Enter a 10-digit Indian mobile number";
  if (k === "classSection" && !/^1[12] [A-Z0-9-]{1,10}$/.test(v))
    return "Use a class and section such as 12 B";
  if ((k === "activity" || k === "participation") && !choices[k].includes(v))
    return "Choose an option";
  return "";
}
export function receipt(data: unknown, code?: string) {
  if (code === "23505")
    throw Error(
      "This performance has already been registered. Contact the organizers if you need your ID.",
    );
  if (code === "P0001")
    throw Error("Please wait five minutes before trying again.");
  if (code === "22023")
    throw Error("Check your details before submitting again.");
  if (code || typeof data !== "string" || !/^ENDNOTE-\d{3,}$/.test(data))
    throw Error("Registration unconfirmed. Check your connection and retry.");
  return data;
}
