import { useEffect, useState } from "react";

// Small fetch wrapper: JSON in, JSON out, readable errors.
async function request(method, path, body) {
  let res;
  try {
    res = await fetch(`/api${path}`, {
      method,
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw Object.assign(new Error("Can’t reach the server. Check your connection and try again."), { status: 0 });
  }
  const data = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) {
    throw Object.assign(new Error(data?.error || "Something went wrong. Try again."), { status: res.status, data });
  }
  return data;
}

export const api = {
  list: () => request("GET", "/matches"),
  get: (id) => request("GET", `/matches/${id}`),
  create: (m) => request("POST", "/matches", m),
  rename: (id, names) => request("PATCH", `/matches/${id}`, names),
  point: (id, winner) => request("POST", `/matches/${id}/points`, { winner }),
  undo: (id) => request("DELETE", `/matches/${id}/points/last`),
  remove: (id) => request("DELETE", `/matches/${id}`),
  restore: (id) => request("POST", `/matches/${id}/restore`),
};

// Free hosting sleeps when idle: tell the user after a short wait.
export function useSlowFlag(loading, ms = 2500) {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    if (!loading) { setSlow(false); return; }
    const t = setTimeout(() => setSlow(true), ms);
    return () => clearTimeout(t);
  }, [loading, ms]);
  return slow;
}
