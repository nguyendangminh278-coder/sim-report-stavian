export const topics = {cu: 'Đồng', al: 'Nhôm', zn: 'Kẽm', other: 'Vĩ mô'};
export type Topic = keyof typeof topics;
export type Story = {
  slug: string; date: string; topic: Topic; title: string; body: string;
  sources: string[]; review: string; time: string;
};
export type Filters = { term: string; topic: string; date: string; type: string };
export const initialFilters: Filters = { term: '', topic: '', date: '', type: '' };

function normalize(s: string) {
  return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d');
}

export function indexStories(stories: Story[]) {
  return stories.map(s => ({
    ...s, search: normalize([s.title, topics[s.topic], s.body, ...s.sources].join(' ')),
  }));
}

export function filterStories(index: ReturnType<typeof indexStories>, f: Filters) {
  const terms = normalize(f.term).trim().split(/\s+/);
  return index.filter(s => (!f.topic || f.topic === s.topic)
    && (!f.date || s.date === f.date)
    && (!f.type || (f.type === 'review' ? !!s.review : s.search.includes('danh gia tac dong')))
    && terms.every(t => s.search.includes(t)));
}

// Some early issues mark an inline phrase as TITLE. Only standalone headings
// may be dropped from a preview, otherwise a sentence would lose its subject.
export function articleText(s: Story) {
  return s.body.replace(/\[TITLE\]([\s\S]*?)\[\/TITLE\]/g, (match, text: string, at: number) => {
    const standalone = !s.body.slice(0,at).split('\n').pop()?.trim()
      && !s.body.slice(at + match.length).split('\n')[0].trim();
    if (standalone && text.length <= 115) return '## ' + text.trim().replace(/\s+/g,' ');
    return text;
  });
}

export function excerpt(s: Story) {
  return articleText(s).replace(/^## .*$/gm,'')
    .replace(/<\/?[bi]>/g,'').replace(/^(BÁO CÁO|CHỈ SỐ KINH TẾ LƯU Ý)[^\n]*\n/i,'')
    .trim().replace(/^(Giá như nào|Chỉ số kinh tế):\s*/i,'').replace(/\s+/g,' ').trim();
}

export function sourceHost(text: string) {
  try {
    const url = new URL(text);
    if (url.protocol === 'https:' && !url.username && !url.password && !/\s/.test(text)) {
      return url.hostname.replace(/^www\./,'');
    }
  } catch { /* Some sources are publisher names only. */ }
  return '';
}
