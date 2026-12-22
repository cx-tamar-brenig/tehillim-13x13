import { CHALLENGE_CONFIG } from "./config.js";

const { participants, totalDays, startDateStr, hebrewDays, title, updatePermissions } = CHALLENGE_CONFIG;

export const DAY_DATES = Array.from({ length: totalDays }, (_, i) => {
  const [y, m, d] = startDateStr.split("-").map(Number);
  return new Date(y, m - 1, d + i);
});

export function formatShortDate(dt) {
  return `${String(dt.getDate()).padStart(2, "0")}.${String(dt.getMonth() + 1).padStart(2, "0")}`;
}

export function formatFullDate(dt) {
  return `יום ${hebrewDays[dt.getDay()]}, ${String(dt.getDate()).padStart(2, "0")}.${String(dt.getMonth() + 1).padStart(2, "0")}.${dt.getFullYear()}`;
}

export function getMaxUnlockedDay() {
  const now = new Date();
  const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startMidnight = new Date(DAY_DATES[0].getFullYear(), DAY_DATES[0].getMonth(), DAY_DATES[0].getDate());
  const diffDays = Math.floor((todayMidnight - startMidnight) / (1000 * 60 * 60 * 24));

  if (diffDays < 0) return 0;
  return Math.min(totalDays, diffDays + 1);
}

export function isDayUnlocked(dayNum) {
  const maxDay = getMaxUnlockedDay();
  return maxDay >= 1 && dayNum <= maxDay;
}

export function getDefaultDay() {
  return Math.max(1, getMaxUnlockedDay());
}

export function getDaysRemaining() {
  const now = new Date();
  const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const endMidnight = new Date(
    DAY_DATES[totalDays - 1].getFullYear(),
    DAY_DATES[totalDays - 1].getMonth(),
    DAY_DATES[totalDays - 1].getDate()
  );
  const diffDays = Math.ceil((endMidnight - todayMidnight) / (1000 * 60 * 60 * 24));
  return Math.max(0, Math.min(totalDays, diffDays));
}

export function canUpdateParticipant(actorName, targetName) {
  if (!actorName || !targetName) return false;
  const allowed = updatePermissions?.[actorName];
  if (Array.isArray(allowed)) {
    return allowed.includes(targetName);
  }
  return actorName === targetName;
}

export function isChecked(checkins, dayNum, name) {
  return Boolean(checkins[`day_${dayNum}`]?.[name]);
}

export function getDayStats(checkins, dayNum) {
  return {
    reported: participants.filter((n) => isChecked(checkins, dayNum, n)),
    missing: participants.filter((n) => !isChecked(checkins, dayNum, n)),
  };
}

export function getParticipantTotal(checkins, name) {
  let count = 0;
  for (let d = 1; d <= totalDays; d++) {
    if (isChecked(checkins, d, name)) count++;
  }
  return count;
}

export function getGrandTotalCheckins(checkins) {
  let count = 0;
  for (let d = 1; d <= totalDays; d++) {
    participants.forEach((n) => {
      if (isChecked(checkins, d, n)) count++;
    });
  }
  return count;
}

export function getLeaderboardStats(checkins) {
  return participants
    .map((name) => ({
      name,
      total: getParticipantTotal(checkins, name),
    }))
    .sort((a, b) => b.total - a.total);
}

export function buildDailySummaryText(checkins, dayNum) {
  const { reported, missing } = getDayStats(checkins, dayNum);
  const dt = DAY_DATES[dayNum - 1];
  return [
    `📊 *סיכום יום ${dayNum} מתוך ${totalDays} (${formatShortDate(dt)}) — ${title}*`,
    `האם אמרתם את פרק י"ג בתהילים 13 פעמים?`,
    ``,
    `✅ דיווחו (${reported.length}/${participants.length}): ${reported.length ? reported.join(", ") : "עדיין אין"}`,
    `⏳ חסרים (${missing.length}/${participants.length}): ${missing.length ? missing.join(", ") : "כולם דיווחו! 🎉"}`,
  ].join("\n");
}

export function buildFinalSummaryText(checkins) {
  const lines = participants.map((name) => {
    const count = getParticipantTotal(checkins, name);
    const badge = count === totalDays ? " 🏆 מושלם!" : "";
    return `• ${name}: ${count}/${totalDays} ימים${badge}`;
  });
  return [
    `🏁 *סיכום מסכם — ${title}*`,
    `כל הכבוד לכל המשתתפים!`,
    ``,
    lines.join("\n"),
    ``,
    `בשורות טובות! ✨`,
  ].join("\n");
}
