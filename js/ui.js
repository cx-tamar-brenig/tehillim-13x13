import { CHALLENGE_CONFIG } from "./config.js";
import {
  DAY_DATES,
  canUpdateParticipant,
  formatFullDate,
  formatShortDate,
  getDayStats,
  getDaysRemaining,
  getGrandTotalCheckins,
  getLeaderboardStats,
  getMaxUnlockedDay,
  isChecked,
  isDayUnlocked,
} from "./logic.js";

const { participants, totalDays, title, footerDatesLabel } = CHALLENGE_CONFIG;
let toastTimer = null;

export function showToast(msg, icon = "✅") {
  const toast = document.getElementById("toast");
  document.getElementById("toast-message").textContent = msg;
  document.getElementById("toast-icon").textContent = icon;
  toast.classList.remove("hidden");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.add("hidden"), 2500);
}

export function setSyncStatus(connected, text) {
  const dot = document.getElementById("sync-dot");
  dot.className = `w-2.5 h-2.5 rounded-full ${connected ? "bg-emerald-400" : "bg-amber-400"}`;
  document.getElementById("sync-text").textContent = text;
}

export function renderActorSelector(currentActor, onActorChange) {
  const select = document.getElementById("current-actor-select");
  if (!select) return;
  select.innerHTML = "";
  participants.forEach((name) => {
    const opt = document.createElement("option");
    opt.value = name;
    opt.textContent = name;
    opt.selected = name === currentActor;
    select.appendChild(opt);
  });
  select.onchange = () => onActorChange(select.value);
}

export function renderFooter() {
  const el = document.getElementById("footer-text");
  if (!el) return;
  el.textContent = `${title} · ${footerDatesLabel} · כל המשתתפים: ${participants.join(", ")}`;
}

export function renderActiveTab(activeTab) {
  document.querySelectorAll(".tab-btn").forEach((btn) => {
    const isActive = btn.dataset.tab === activeTab;
    btn.className = isActive
      ? "tab-btn inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold transition bg-navy-900 text-white shadow"
      : "tab-btn inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition text-slate-600 hover:bg-slate-100";
  });

  document.getElementById("view-daily").classList.toggle("hidden", activeTab !== "daily");
  document.getElementById("view-matrix").classList.toggle("hidden", activeTab !== "matrix");
  document.getElementById("view-leaderboard").classList.toggle("hidden", activeTab !== "leaderboard");
}

export function renderKPIs(checkins, selectedDay) {
  const { reported } = getDayStats(checkins, selectedDay);
  const count = reported.length;
  const pct = Math.round((count / participants.length) * 100);
  const grandTotal = getGrandTotalCheckins(checkins);
  const totalPsalms = grandTotal * 13;
  const daysLeft = getDaysRemaining();

  document.getElementById("header-day-badge").textContent = `יום ${selectedDay} מתוך ${totalDays}`;
  document.getElementById("kpi-day-num").textContent = selectedDay;
  document.getElementById("kpi-daily-count").textContent = count;
  document.getElementById("kpi-daily-pct").textContent = `${pct}%`;
  document.getElementById("kpi-total-psalms").textContent = totalPsalms.toLocaleString("he-IL");
  document.getElementById("kpi-days-left").textContent = daysLeft;
}

function renderDayPills(checkins, selectedDay, onSelectDay) {
  const container = document.getElementById("day-pills");
  container.innerHTML = "";

  for (let d = 1; d <= totalDays; d++) {
    const { reported } = getDayStats(checkins, d);
    const active = d === selectedDay;
    const allDone = reported.length === participants.length;
    const unlocked = isDayUnlocked(d);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.disabled = !unlocked;
    btn.title = unlocked ? `יום ${d}` : `יום ${d} ייפתח ב-${formatShortDate(DAY_DATES[d - 1])}`;
    btn.className = `py-2 px-1 rounded-xl text-center border transition ${
      !unlocked
        ? "bg-slate-100/70 text-slate-300 border-slate-200/70 opacity-50 cursor-not-allowed"
        : active
          ? "bg-navy-900 text-white border-navy-900 shadow"
          : allDone
            ? "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100"
            : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
    }`;
    btn.innerHTML = `
      <div class="text-xs font-extrabold leading-none">${d}</div>
      <div class="text-[10px] mt-1 ${active ? "text-gold-200" : "text-slate-400"}">${reported.length}/${participants.length}</div>
    `;
    if (unlocked) {
      btn.addEventListener("click", () => onSelectDay(d));
    }
    container.appendChild(btn);
  }
}

export function renderDaily(checkins, selectedDay, currentActor, { onSelectDay, onToggle }) {
  const maxDay = getMaxUnlockedDay();
  const dayUnlocked = isDayUnlocked(selectedDay);
  document.getElementById("selected-day-title").textContent = `יום ${selectedDay} מתוך ${totalDays}`;
  document.getElementById("selected-day-date").textContent = formatFullDate(DAY_DATES[selectedDay - 1]);
  document.getElementById("prev-day-btn").disabled = selectedDay <= 1;
  document.getElementById("next-day-btn").disabled = selectedDay >= totalDays || selectedDay >= maxDay;

  renderDayPills(checkins, selectedDay, onSelectDay);

  const { reported, missing } = getDayStats(checkins, selectedDay);
  const pct = Math.round((reported.length / participants.length) * 100);
  document.getElementById("daily-bar-label").textContent = `${pct}%`;
  document.getElementById("daily-progress-bar").style.width = `${pct}%`;

  const grid = document.getElementById("participants-grid");
  grid.innerHTML = "";

  participants.forEach((name) => {
    const checked = isChecked(checkins, selectedDay, name);
    const permitted = canUpdateParticipant(currentActor, name);
    const allowed = dayUnlocked && permitted;
    const initial = name.charAt(0);
    const card = document.createElement("button");
    card.type = "button";
    card.disabled = !allowed;
    card.title = !dayUnlocked
      ? "טרם נפתח"
      : permitted
        ? `לחצו לסימון או ביטול V עבור ${name}`
        : `אין הרשאה ל-${currentActor} לעדכן עבור ${name}`;
    card.className = `check-pop group flex items-center gap-3 p-3.5 rounded-2xl border-2 text-right transition-all ${
      !allowed
        ? "bg-slate-50 border-slate-200 opacity-60 cursor-not-allowed"
        : checked
          ? "bg-emerald-50 border-emerald-500 shadow-sm"
          : "bg-white border-slate-200 hover:border-gold-400 hover:bg-gold-100/20"
    }`;
    const statusText = checked
      ? "סימן V ✓"
      : !dayUnlocked
        ? "טרם נפתח"
        : permitted
          ? "טרם דיווח"
          : "לצפייה בלבד";
    card.innerHTML = `
      <div class="w-11 h-11 rounded-xl flex items-center justify-center text-base font-black flex-shrink-0 transition ${
        checked
          ? "bg-emerald-500 text-white"
          : "bg-navy-900/5 text-navy-900 group-hover:bg-gold-100 group-hover:text-gold-600"
      }">
        ${initial}
      </div>
      <div class="flex-1 min-w-0">
        <div class="font-bold text-base text-navy-900 truncate">${name}</div>
        <div class="text-[11px] font-semibold ${checked ? "text-emerald-700" : "text-slate-400"}">
          ${statusText}
        </div>
      </div>
      <div class="w-7 h-7 rounded-full flex items-center justify-center text-xs font-black flex-shrink-0 ${
        checked
          ? "bg-emerald-600 text-white"
          : "bg-slate-100 text-slate-300 border border-slate-200"
      }">
        ${checked ? "V" : ""}
      </div>
    `;
    if (allowed) {
      card.addEventListener("click", () => onToggle(selectedDay, name));
    }
    grid.appendChild(card);
  });

  document.getElementById("reported-count-badge").textContent = reported.length;
  document.getElementById("missing-count-badge").textContent = missing.length;
  document.getElementById("reported-list").textContent = reported.length ? reported.join(", ") : "עדיין לא דיווחו היום";
  document.getElementById("missing-list").textContent = missing.length ? missing.join(", ") : "כולם דיווחו היום! 🎉";
}

export function renderMatrix(checkins, selectedDay, currentActor, onToggle) {
  const thead = document.getElementById("matrix-head");
  const tbody = document.getElementById("matrix-body");

  let headHtml = `<th class="py-3 px-3 text-right font-extrabold text-navy-900 min-w-[110px]">משתתף</th>`;
  for (let d = 1; d <= totalDays; d++) {
    const isCurrent = d === selectedDay;
    const unlocked = isDayUnlocked(d);
    headHtml += `<th class="py-2.5 px-1 text-center ${isCurrent ? "bg-gold-100/70 rounded-t-xl" : ""} ${!unlocked ? "opacity-50" : ""}">
      <div class="text-xs font-extrabold ${isCurrent ? "text-navy-900" : "text-slate-700"}">${d}</div>
      <div class="text-[10px] font-normal text-slate-400">${formatShortDate(DAY_DATES[d - 1])}</div>
    </th>`;
  }
  headHtml += `<th class="py-3 px-3 text-center font-extrabold text-navy-900 min-w-[120px]">סה״כ / התקדמות</th>`;
  thead.innerHTML = headHtml;

  tbody.innerHTML = "";
  let totalAll = 0;

  participants.forEach((name) => {
    const tr = document.createElement("tr");
    tr.className = "hover:bg-slate-50/80 transition";

    const nameTd = document.createElement("td");
    nameTd.className = "py-2.5 px-3 font-bold text-navy-900";
    nameTd.textContent = name;
    tr.appendChild(nameTd);

    let rowTotal = 0;
    const permitted = canUpdateParticipant(currentActor, name);

    for (let d = 1; d <= totalDays; d++) {
      const checked = isChecked(checkins, d, name);
      if (checked) rowTotal++;
      const isCurrent = d === selectedDay;
      const unlocked = isDayUnlocked(d);
      const allowed = unlocked && permitted;
      const td = document.createElement("td");
      td.className = `py-2 px-1 text-center ${isCurrent ? "bg-gold-100/30" : ""}`;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.disabled = !allowed;
      btn.className = `w-8 h-8 mx-auto rounded-lg flex items-center justify-center text-xs font-black transition ${
        !allowed
          ? "bg-slate-100/60 text-slate-200 opacity-50 cursor-not-allowed"
          : checked
            ? "bg-emerald-500 text-white shadow-sm hover:bg-emerald-600"
            : "bg-slate-100 text-slate-300 hover:bg-gold-100 hover:text-gold-600"
      }`;
      btn.textContent = checked ? "V" : "·";
      btn.title = !unlocked
        ? `יום ${d} עדיין לא נפתח`
        : permitted
          ? `${name} - יום ${d} (${formatShortDate(DAY_DATES[d - 1])})`
          : `אין הרשאה ל-${currentActor} לעדכן עבור ${name}`;
      if (allowed) {
        btn.addEventListener("click", () => onToggle(d, name));
      }
      td.appendChild(btn);
      tr.appendChild(td);
    }

    totalAll += rowTotal;
    const pct = Math.round((rowTotal / totalDays) * 100);
    const totalTd = document.createElement("td");
    totalTd.className = "py-2.5 px-3";
    totalTd.innerHTML = `
      <div class="flex items-center gap-2 justify-center">
        <div class="w-16 h-2 bg-slate-100 rounded-full overflow-hidden">
          <div class="h-full ${rowTotal === totalDays ? "bg-gold-500" : "bg-emerald-500"} rounded-full" style="width:${pct}%"></div>
        </div>
        <span class="text-xs font-extrabold ${rowTotal === totalDays ? "text-gold-600" : "text-navy-900"} w-10 text-left">${rowTotal}/${totalDays}</span>
      </div>
    `;
    tr.appendChild(totalTd);
    tbody.appendChild(tr);
  });

  document.getElementById("matrix-total-checkins").textContent = totalAll;
}

export function renderLeaderboard(checkins) {
  const container = document.getElementById("leaderboard-list");
  container.innerHTML = "";

  const stats = getLeaderboardStats(checkins);
  const grandTotal = stats.reduce((sum, item) => sum + item.total, 0);
  document.getElementById("lb-grand-total").textContent = `${grandTotal} / ${participants.length * totalDays}`;

  stats.forEach((item, idx) => {
    const pct = Math.round((item.total / totalDays) * 100);
    const isPerfect = item.total === totalDays;
    const medal =
      idx === 0 && item.total > 0 ? "🥇" :
      idx === 1 && item.total > 0 ? "🥈" :
      idx === 2 && item.total > 0 ? "🥉" : `#${idx + 1}`;

    const card = document.createElement("div");
    card.className = `p-4 rounded-2xl border transition ${
      isPerfect
        ? "bg-gold-100/50 border-gold-400 shadow-sm"
        : "bg-slate-50/70 border-slate-200/80"
    }`;
    card.innerHTML = `
      <div class="flex items-center justify-between mb-2">
        <div class="flex items-center gap-3">
          <span class="w-8 h-8 rounded-full bg-white border border-slate-200 flex items-center justify-center text-sm font-black text-navy-900">${medal}</span>
          <span class="text-base font-extrabold text-navy-900">${item.name}</span>
          ${isPerfect ? `<span class="text-xs font-bold bg-gold-400 text-navy-950 px-2.5 py-0.5 rounded-full">השלים 13/13!</span>` : ""}
        </div>
        <div class="text-left">
          <span class="text-sm font-black text-navy-900">${item.total} / ${totalDays}</span>
          <span class="text-xs text-slate-400 mr-1">(${item.total * 13} פרקים)</span>
        </div>
      </div>
      <div class="w-full h-2.5 bg-white rounded-full overflow-hidden border border-slate-200/70">
        <div class="h-full ${isPerfect ? "bg-gradient-to-l from-gold-400 to-gold-600" : "bg-gradient-to-l from-emerald-500 to-emerald-600"} rounded-full transition-all duration-500" style="width:${pct}%"></div>
      </div>
    `;
    container.appendChild(card);
  });
}

export function bindPsalmModal(onMarkTodayForActor) {
  const modal = document.getElementById("psalm-modal");
  const countBtn = document.getElementById("psalm-count-btn");
  const countBadge = document.getElementById("psalm-count-badge");
  const markVBtn = document.getElementById("psalm-mark-v-btn");
  const resetBtn = document.getElementById("psalm-reset-btn");

  let psalmCount = 0;

  function renderPsalmCount() {
    if (!countBadge || !countBtn) return;
    countBadge.textContent = `${psalmCount} / 13`;
    const completed = psalmCount >= 13;
    countBtn.className = completed
      ? "inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-extrabold px-4 py-2 rounded-xl shadow transition"
      : "inline-flex items-center gap-2 bg-gold-500 hover:bg-gold-400 text-navy-950 text-sm font-extrabold px-4 py-2 rounded-xl shadow transition";
    countBadge.className = completed
      ? "bg-white text-emerald-700 text-xs font-black px-2.5 py-0.5 rounded-full"
      : "bg-navy-900 text-gold-200 text-xs font-black px-2.5 py-0.5 rounded-full";
    markVBtn?.classList.toggle("hidden", !completed);
  }

  function resetPsalmCount() {
    psalmCount = 0;
    renderPsalmCount();
  }

  function closeModal() {
    modal.classList.add("hidden");
    resetPsalmCount();
  }

  document.getElementById("open-psalm-btn").addEventListener("click", () => {
    resetPsalmCount();
    modal.classList.remove("hidden");
  });

  countBtn?.addEventListener("click", () => {
    psalmCount += 1;
    renderPsalmCount();
    if (psalmCount === 13) {
      showToast("השלמת 13 פעמים את פרק י״ג! אפשר לסמן V להיום", "🎉");
    }
  });

  markVBtn?.addEventListener("click", async () => {
    if (typeof onMarkTodayForActor === "function") {
      const marked = await onMarkTodayForActor();
      if (marked) {
        closeModal();
      }
    }
  });

  resetBtn?.addEventListener("click", resetPsalmCount);
  document.getElementById("close-psalm-btn").addEventListener("click", closeModal);
  document.getElementById("close-psalm-footer-btn").addEventListener("click", closeModal);
  modal.addEventListener("click", (e) => {
    if (e.target === modal) closeModal();
  });

  renderPsalmCount();
}