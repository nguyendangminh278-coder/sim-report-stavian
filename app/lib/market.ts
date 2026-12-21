export const metals = { Cu: 'Đồng', Al: 'Nhôm', Zn: 'Kẽm' } as const;
export type Metal = keyof typeof metals;
export const codes = Object.keys(metals) as Metal[];
export type Day = { date: string; cash: number; three: number; stock: number };
type Article = { title: string; source: string; url: string; time: string };
export type Market = Record<Metal, { source: string; daily: Day[]; news: Article[] }>;

export function sessionDates(data: Market) {
  // Compare the three contracts only on sessions published for every metal.
  const dates = data.Cu.daily.map(row => row.date);
  return dates.filter(date => codes.every(code => data[code].daily.some(row => row.date === date))).sort().reverse();
}

export function windowFor(daily: Day[], date: string, range: number) {
  const rows = daily.filter(row => row.date <= date);
  const current = rows.at(-1);
  const previous = rows.at(-2);
  if (!current) throw new Error('Không có dữ liệu cho phiên này.');
  return {
    current,
    delta: previous ? current.stock - previous.stock : null,
    series: rows.slice(-range),
  };
}

export function articlesFor(data: Market, filter: Metal | 'all', until?: string) {
  const groups = new Map<string, Article & { metals: Metal[] }>();
  for (const code of codes) {
    if (filter !== 'all' && filter !== code) continue;
    for (const item of data[code].news) {
      if (until && item.time.slice(0, 10) > until) continue;
      const key = item.title.trim().toLowerCase();
      const existing = groups.get(key);
      if (existing) existing.metals.push(code);
      else groups.set(key, { ...item, metals: [code] });
    }
  }
  return [...groups.values()].sort((a, b) => b.time.localeCompare(a.time));
}
