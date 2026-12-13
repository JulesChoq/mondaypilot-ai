export const TONE_COLORS = {
  done: "#00c875",
  working: "#fdab3d",
  stuck: "#e2445c",
  review: "#a25ddc",
  idle: "#8b93a1",
};

export const SCORE_COLORS = {
  Healthy: "#00c875",
  Watch: "#fdab3d",
  "At risk": "#e2445c",
};

export const TONE_LABELS = {
  done: "Done",
  working: "In progress",
  stuck: "Stuck",
  review: "In review",
  idle: "Not started",
};

export function statusTone(label = "") {
  const value = String(label).toLowerCase();
  if (
    /done|complete|closed|shipped|approved|live|fait|termin|fini|livr|valid|clôtur|clos|hecho|completad|listo|fertig|erledigt/.test(
      value,
    )
  )
    return "done";
  if (
    /stuck|block|hold|waiting|overdue|escalat|bloqu|retard|en attente|suspend|atascad|en espera|pendiente de|blockiert|wartet/.test(
      value,
    )
  )
    return "stuck";
  if (/review|qa|verify|feedback|approval|revue|relecture|vérific|revisión|revision|prüfung/.test(value))
    return "review";
  if (
    /not started|todo|to do|new|backlog|planned|idea|later|pas commenc|non commenc|à faire|a faire|planifi|idée|por hacer|sin empezar|geplant|offen/.test(
      value,
    )
  )
    return "idle";
  if (/working|progress|doing|active|started|ongoing|en cours|cours|traitement|démarr|en progres|en curso|in arbeit/.test(value))
    return "working";
  return "idle";
}

const ENGLISH_STATUS = {
  "pas commencé": "Not started",
  "pas commence": "Not started",
  "non commencé": "Not started",
  "non commence": "Not started",
  "à démarrer": "Not started",
  "a demarrer": "Not started",
  "à faire": "To do",
  "a faire": "To do",
  "to-do": "To do",
  "en cours": "In progress",
  "en cours de traitement": "In progress",
  "en traitement": "In progress",
  "en cours de réalisation": "In progress",
  "bloqué": "Blocked",
  "bloque": "Blocked",
  "en attente": "Waiting",
  "en pause": "On hold",
  "en revue": "In review",
  "en cours de revue": "In review",
  "en relecture": "In review",
  "à valider": "To review",
  "a valider": "To review",
  "en test": "In testing",
  "en validation": "In review",
  "validé": "Approved",
  "valide": "Approved",
  "fait": "Done",
  "terminé": "Done",
  "termine": "Done",
  "terminée": "Done",
  "terminer": "Done",
  "livré": "Delivered",
  "livre": "Delivered",
  "clôturé": "Closed",
  "cloture": "Closed",
  "annulé": "Cancelled",
  "annule": "Cancelled",
  "abandonné": "Dropped",
  "espace de travail principal": "Main workspace",
  "espace de travail": "Workspace",
  "tâches": "Tasks",
  "taches": "Tasks",
  "groupe": "Group",
};

export function englishStatus(label = "") {
  const raw = String(label ?? "").trim();
  if (!raw) return raw;
  return ENGLISH_STATUS[raw.toLowerCase()] ?? raw;
}

export const englishLabel = englishStatus;

export function breakdownSegments(breakdown = {}) {
  const merged = {};
  for (const [label, count] of Object.entries(breakdown)) {
    const name = englishStatus(label);
    merged[name] = (merged[name] ?? 0) + (Number(count) || 0);
  }

  return Object.entries(merged)
    .filter(([, count]) => Number(count) > 0)
    .map(([label, count]) => ({
      label,
      count: Number(count),
      tone: statusTone(label),
      color: TONE_COLORS[statusTone(label)],
    }))
    .sort((a, b) => b.count - a.count);
}

export function totalsByTone(boards = []) {
  const totals = { done: 0, working: 0, stuck: 0, review: 0, idle: 0 };
  let items = 0;
  for (const board of boards) {
    for (const [label, count] of Object.entries(board.status_breakdown ?? {})) {
      const value = Number(count) || 0;
      totals[statusTone(label)] += value;
      items += value;
    }
  }
  const completion = items > 0 ? Math.round((totals.done / items) * 100) : 0;
  return { ...totals, items, completion };
}