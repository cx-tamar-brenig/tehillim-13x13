export const SUPABASE_CONFIG = {
  url: "https://vwefpujgmrlzwhxtsnly.supabase.co",
  anonKey: "sb_publishable_ftnR7Tip5Sa2R7ih8tV_VQ_-Ko3mMOE",
  tableName: "tehillim_checkins",
  storageKey: "tehillim_13x13_supabase_cache_v1",
};

export const CHALLENGE_CONFIG = {
  title: "תהילים  פרק י''ג לזיווג הגון יעקב שלמה בן מאטל חנה רחל",
  dateRangeLabel: "23.12.2026 – 04.01.2027",
  footerDatesLabel: "23 בדצמבר 2026 עד 4 בינואר 2027",
  participants: [
    "אבא", "אמא", "חננאל", "רות", "מוטי", "תמר",
    "צבי", "רבקה", "יהודה", "נעה", "ציבי", "מירי", "שולמית",
  ],
  totalDays: 13,
  startDateStr: "2026-12-23",
  hebrewDays: ["ראשון", "שני", "שלישי", "רביעי", "חמישי", "שישי", "שבת"],
  actorStorageKey: "tehillim_13x13_current_actor_v1",
  updatePermissions: {
    "תמר": [
      "אבא", "אמא", "חננאל", "רות", "מוטי", "תמר",
      "צבי", "רבקה", "יהודה", "נעה", "ציבי", "מירי", "שולמית",
    ],
    "רות": ["רות", "חננאל"],
    "רבקה": ["רבקה", "צבי"],
    "יהודה": ["יהודה", "נעה"],
    "נעה": ["נעה", "יהודה"],
    "אבא": ["אבא", "אמא"],
    "אמא": ["אבא", "אמא"],
    "ציבי": ["ציבי"],
    "מירי": ["מירי"],
    "שולמית": ["שולמית"],
  },
};
