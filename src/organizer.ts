let session = "";
export async function organizer(action: string, payload: unknown = null) {
  const auth = session;
  if (action === "logout") session = "";
  const r = await fetch("/api/organizer", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + auth,
    },
    body: JSON.stringify({ action, payload }),
    signal: AbortSignal.timeout(18000),
  });
  if (!r.ok) throw Error(String(r.status));
  const data = await r.json();
  if (action === "login") session = data.session;
  return data;
}
