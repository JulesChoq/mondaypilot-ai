export const HOLIDAY_COUNTRIES = [
  { code: "US", name: "United States" },
  { code: "GB", name: "United Kingdom" },
  { code: "DE", name: "Germany" },
  { code: "FR", name: "France" },
  { code: "CA", name: "Canada" },
];

const dayKey = (value) => {
  const key = String(value ?? "").slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(key) ? key : null;
};

async function fetchCountryHolidays(year, code) {
  const response = await fetch(`https://date.nager.at/api/v3/PublicHolidays/${year}/${code}`);
  if (!response.ok) throw new Error(`Holiday API responded with ${response.status}`);
  const rows = await response.json();
  return Array.isArray(rows) ? rows : [];
}

async function fetchAllCountries() {
  const year = new Date().getUTCFullYear();
  return Promise.all(
    HOLIDAY_COUNTRIES.flatMap((country) =>
      [year, year + 1].map(async (target) => {
        const list = await fetchCountryHolidays(target, country.code);
        return list.map((row) => ({ ...row, country: country.code }));
      }),
    ),
  );
}

export async function loadHolidayCalendar({ includePast = false } = {}) {
  const today = new Date().toISOString().slice(0, 10);

  let lists;
  try {
    lists = await fetchAllCountries();
  } catch {
    return { ok: false, today, byDate: {} };
  }

  const byDate = {};
  for (const row of lists.flat()) {
    if (!row?.date) continue;
    if (!includePast && row.date < today) continue;
    const entry = byDate[row.date] ?? { date: row.date, name: row.name, countries: [] };
    if (!entry.countries.includes(row.country)) entry.countries.push(row.country);
    byDate[row.date] = entry;
  }

  return { ok: true, today, byDate };
}

export async function loadHolidayOverlap(items = [], { upcoming = 40 } = {}) {
  const today = new Date().toISOString().slice(0, 10);

  let lists;
  try {
    lists = await fetchAllCountries();
  } catch {
    return {
      ok: false,
      source: "date.nager.at",
      countries: HOLIDAY_COUNTRIES,
      today,
      holidays: [],
      flaggedCount: 0,
      projectCount: 0,
      message: "The holiday calendar could not be reached.",
    };
  }

  const dueByDate = new Map();
  for (const item of items) {
    const key = dayKey(item.due_date);
    if (!key) continue;
    const entry = dueByDate.get(key) ?? { count: 0, items: [] };
    entry.count += 1;
    if (entry.items.length < 4) {
      entry.items.push({
        id: item.id,
        name: item.name,
        board: item.board_name || "",
        owner: item.owner_name || "",
        url: item.item_url || "",
      });
    }
    dueByDate.set(key, entry);
  }

  const byDate = new Map();
  for (const row of lists.flat()) {
    if (!row?.date || row.date < today) continue;
    const entry = byDate.get(row.date) ?? {
      date: row.date,
      name: row.name,
      localNames: [],
      countries: [],
    };
    if (!entry.countries.includes(row.country)) entry.countries.push(row.country);
    if (row.localName && !entry.localNames.includes(row.localName)) {
      entry.localNames.push(row.localName);
    }
    byDate.set(row.date, entry);
  }

  const all = [...byDate.values()]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((holiday) => {
      const due = dueByDate.get(holiday.date);
      return { ...holiday, dueCount: due?.count ?? 0, items: due?.items ?? [] };
    });

  const flagged = all.filter((holiday) => holiday.dueCount > 0);

  return {
    ok: true,
    source: "date.nager.at",
    countries: HOLIDAY_COUNTRIES,
    today,
    holidays: all.filter((holiday, index) => holiday.dueCount > 0 || index < upcoming),
    flaggedCount: flagged.length,
    projectCount: flagged.reduce((sum, holiday) => sum + holiday.dueCount, 0),
  };
}