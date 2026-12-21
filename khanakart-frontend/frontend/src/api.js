import { useState, useEffect, useCallback, useRef } from "react";

const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";
let onUnauthorized = null;

export function setUnauthorizedHandler(fn) {
  onUnauthorized = fn;
}

export async function api(path, method = "GET", body, signal) {
  const token = sessionStorage.getItem("token");
  const res = await fetch(BASE_URL + path, {
    method,
    signal,
    headers: {
      "Content-Type": "application/json",
      ...(token && { Authorization: "Bearer " + token }),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const text = await res.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { detail: text };
    }
  }

  if (res.status === 401 && !path.startsWith("/auth/")) {
    onUnauthorized?.();
  }

  if (!res.ok) {
    const detail = data?.detail;
    const msg = Array.isArray(detail)
      ? detail.map((e) => `${e.loc?.at(-1) || "field"}: ${e.msg}`).join(", ")
      : detail || `Request failed (${res.status})`;
    throw new Error(msg);
  }
  return data;
}

export function useLive(path, { enabled = true, interval = 4500 } = {}) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const abortRef = useRef(null);

  const load = useCallback(
    async (silent = false) => {
      if (!enabled || !path) return;
      abortRef.current?.abort();
      const ctrl = new AbortController();
      abortRef.current = ctrl;
      if (!silent) setLoading((prev) => prev && data === null);
      try {
        const res = await api(path, "GET", undefined, ctrl.signal);
        setData(res);
        setError("");
      } catch (e) {
        if (e.name !== "AbortError") setError(e.message);
      } finally {
        if (!ctrl.signal.aborted) setLoading(false);
      }
    },
    [path, enabled]
  );

  useEffect(() => {
    if (!enabled) return;
    setLoading(true);
    load(false);
    const t = setInterval(() => load(true), interval);
    return () => {
      clearInterval(t);
      abortRef.current?.abort();
    };
  }, [load, enabled, interval]);

  return { data, error, loading, load: () => load(false) };
}
