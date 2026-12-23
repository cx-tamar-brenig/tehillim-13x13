import { CHALLENGE_CONFIG } from "./config.js";
import {
  fetchCheckinsFromSupabase,
  loadLocalCache,
  saveLocalCache,
  upsertCheckinToSupabase,
} from "./db.js";
import {
  buildDailySummaryText,
  buildFinalSummaryText,
  canUpdateParticipant,
  getDefaultDay,
  getMaxUnlockedDay,
  isChecked,
  isDayUnlocked,
} from "./logic.js";
import {
  bindPsalmModal,
  renderActiveTab,
  renderActorSelector,
  renderDaily,
  renderFooter,
  renderKPIs,
  renderLeaderboard,
  renderMatrix,
  setSyncStatus,
  showToast,
} from "./ui.js";

function loadCurrentActor() {
  try {
    const saved = localStorage.getItem(CHALLENGE_CONFIG.actorStorageKey);
    if (saved && CHALLENGE_CONFIG.participants.includes(saved)) return saved;
  } catch {
    // התעלמות משגיאות אחסון מקומי
  }
  return "תמר";
}

function saveCurrentActor(actor) {
  try {
    localStorage.setItem(CHALLENGE_CONFIG.actorStorageKey, actor);
  } catch {
    // התעלמות משגיאות אחסון מקומי
  }
}

const state = {
  selectedDay: getDefaultDay(),
  activeTab: "daily",
  currentActor: loadCurrentActor(),
  checkins: loadLocalCache(),
};

let pendingWrites = 0;

async function copyText(text, successMsg) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      showToast(successMsg, "📋");
      return;
    }
  } catch {
    // מעבר ל-fallback למטה
  }

  const ta = document.createElement("textarea");
  ta.value = text;
  ta.style.position = "fixed";
  ta.style.opacity = "0";
  document.body.appendChild(ta);
  ta.select();
  try {
    document.execCommand("copy");
    showToast(successMsg, "📋");
  } catch {
    showToast("לא הצלחנו להעתיק", "⚠️");
  } finally {
    document.body.removeChild(ta);
  }
}

function renderAll() {
  renderActorSelector(state.currentActor, (actor) => {
    state.currentActor = actor;
    saveCurrentActor(actor);
    renderAll();
    showToast(`מחובר כעת כ: ${actor}`, "👤");
  });
  renderActiveTab(state.activeTab);
  renderKPIs(state.checkins, state.selectedDay);
  renderDaily(state.checkins, state.selectedDay, state.currentActor, {
    onSelectDay: (day) => {
      if (!isDayUnlocked(day)) {
        showToast("עדיין לא הגיע התאריך של היום הזה", "⏳");
        return;
      }
      state.selectedDay = day;
      renderAll();
    },
    onToggle: toggleParticipant,
  });
  renderMatrix(state.checkins, state.selectedDay, state.currentActor, toggleParticipant);
  renderLeaderboard(state.checkins);
}

async function setParticipantChecked(dayNum, name, checkedValue) {
  if (!isDayUnlocked(dayNum)) {
    showToast("אי אפשר לדווח על יום שעדיין לא הגיע", "⏳");
    return false;
  }
  if (!canUpdateParticipant(state.currentActor, name)) {
    showToast(`אין הרשאה ל-${state.currentActor} לעדכן עבור ${name}`, "🔒");
    return false;
  }

  const dayKey = `day_${dayNum}`;
  const prevVal = isChecked(state.checkins, dayNum, name);
  const newVal = Boolean(checkedValue);

  if (prevVal === newVal) {
    return true;
  }

  if (!state.checkins[dayKey]) state.checkins[dayKey] = {};
  state.checkins[dayKey][name] = newVal;
  saveLocalCache(state.checkins);
  renderAll();

  pendingWrites++;
  try {
    await upsertCheckinToSupabase(dayNum, name, newVal);
    setSyncStatus(true, "מסונכרן עם Supabase");
    return true;
  } catch (err) {
    console.error("Supabase write error:", err);
    state.checkins[dayKey][name] = prevVal;
    saveLocalCache(state.checkins);
    renderAll();
    setSyncStatus(false, `שגיאת שמירה (${err.message})`);
    showToast("השינוי לא נשמר בשרת — הוחזר לסטטוס הקודם", "⚠️");
    return false;
  } finally {
    pendingWrites = Math.max(0, pendingWrites - 1);
  }
}

async function toggleParticipant(dayNum, name) {
  const nextVal = !isChecked(state.checkins, dayNum, name);
  await setParticipantChecked(dayNum, name, nextVal);
}

async function markTodayForCurrentActor() {
  const maxDay = getMaxUnlockedDay();
  if (maxDay < 1) {
    showToast("האתגר עדיין לא נפתח לדיווח", "⏳");
    return false;
  }

  const targetDay = isDayUnlocked(state.selectedDay) ? state.selectedDay : maxDay;
  const actor = state.currentActor;

  if (!canUpdateParticipant(actor, actor)) {
    showToast(`אין הרשאה ל-${actor} לעדכן עבור עצמו`, "🔒");
    return false;
  }

  const alreadyChecked = isChecked(state.checkins, targetDay, actor);
  if (alreadyChecked) {
    showToast(`${actor} כבר מסומן V ביום ${targetDay}`, "✅");
    return true;
  }

  const ok = await setParticipantChecked(targetDay, actor, true);
  if (ok) {
    showToast(`סומן V עבור ${actor} ביום ${targetDay}!`, "✅");
  }
  return ok;
}

async function syncNow() {
  if (pendingWrites > 0) return;

  try {
    const remote = await fetchCheckinsFromSupabase();
    if (pendingWrites > 0) return;
    state.checkins = remote;
    saveLocalCache(state.checkins);
    setSyncStatus(true, "מסונכרן עם Supabase");
    renderAll();
  } catch (err) {
    console.error("Supabase read error:", err);
    setSyncStatus(false, `שגיאת סנכרון (${err.message})`);
  }
}

function bindEvents() {
  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.activeTab = btn.dataset.tab;
      renderActiveTab(state.activeTab);
    });
  });

  document.getElementById("prev-day-btn").addEventListener("click", () => {
    if (state.selectedDay > 1) {
      state.selectedDay--;
      renderAll();
    }
  });

  document.getElementById("next-day-btn").addEventListener("click", () => {
    const maxDay = getMaxUnlockedDay();
    if (state.selectedDay < CHALLENGE_CONFIG.totalDays && state.selectedDay < maxDay) {
      state.selectedDay++;
      renderAll();
    } else {
      showToast("עדיין לא הגיע התאריך של היום הבא", "⏳");
    }
  });

  document.getElementById("copy-summary-btn").addEventListener("click", () => {
    copyText(
      buildDailySummaryText(state.checkins, state.selectedDay),
      "סיכום היום הועתק! מוכן להדבקה ב-Google Chat"
    );
  });

  document.getElementById("copy-final-summary-btn").addEventListener("click", () => {
    copyText(
      buildFinalSummaryText(state.checkins),
      "הסיכום הסופי הועתק! מוכן להדבקה ב-Google Chat"
    );
  });

  bindPsalmModal(markTodayForCurrentActor);
}

bindEvents();
renderFooter();
renderAll();
syncNow();
setInterval(syncNow, 8000);