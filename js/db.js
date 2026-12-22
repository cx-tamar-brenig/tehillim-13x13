import { SUPABASE_CONFIG } from "./config.js";

export function loadLocalCache() {
  try {
    return JSON.parse(localStorage.getItem(SUPABASE_CONFIG.storageKey) || "{}");
  } catch {
    return {};
  }
}

export function saveLocalCache(data) {
  try {
    localStorage.setItem(SUPABASE_CONFIG.storageKey, JSON.stringify(data));
  } catch {
    // התעלמות משגיאות אחסון מקומי
  }
}

export async function fetchCheckinsFromSupabase() {
  const url = `${SUPABASE_CONFIG.url}/rest/v1/${SUPABASE_CONFIG.tableName}?select=day_num,participant_name,checked`;
  const res = await fetch(url, {
    cache: "no-store",
    headers: {
      apikey: SUPABASE_CONFIG.anonKey,
      Authorization: `Bearer ${SUPABASE_CONFIG.anonKey}`,
    },
  });

  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }

  const rows = await res.json();
  const next = {};
  for (const row of rows) {
    const key = `day_${row.day_num}`;
    if (!next[key]) next[key] = {};
    next[key][row.participant_name] = Boolean(row.checked);
  }
  return next;
}

export async function upsertCheckinToSupabase(dayNum, name, checked) {
  const url = `${SUPABASE_CONFIG.url}/rest/v1/${SUPABASE_CONFIG.tableName}?on_conflict=day_num,participant_name`;
  const res = await fetch(url, {
    method: "POST",
    cache: "no-store",
    headers: {
      apikey: SUPABASE_CONFIG.anonKey,
      Authorization: `Bearer ${SUPABASE_CONFIG.anonKey}`,
      "Content-Type": "application/json",
      Prefer: "resolution=merge-duplicates",
    },
    body: JSON.stringify([
      {
        day_num: dayNum,
        participant_name: name,
        checked,
        updated_at: new Date().toISOString(),
      },
    ]),
  });

  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
}