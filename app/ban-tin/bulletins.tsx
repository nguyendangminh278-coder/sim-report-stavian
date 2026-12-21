'use client';

import { useEffect, useMemo, useState, type MouseEvent } from 'react';
import { articleText, excerpt, filterStories, indexStories, initialFilters, sourceHost, topics, type Filters, type Story } from '../lib/bulletins';
import Cover from './cover';
import '@fontsource-variable/source-serif-4/index.css';
import './bulletins.css';

const path = (process.env.NEXT_PUBLIC_BASE_PATH || '') + '/';
const url = path + '?tab=ban-tin';
const day = (date: string) => date.split('-').reverse().join('/');
const storyUrl = (s: Story) => url + '&bai=' + s.slug;
const pageSize = 12;

function inline(line: string) {
  return line.split(/(<b>.*?<\/b>|<i>.*?<\/i>|https:\/\/\S+)/gi).map((s,i) => {
    if (s.startsWith('<b>')) return <strong key={i}>{s.slice(3,-4)}</strong>;
    if (s.startsWith('<i>')) return <em key={i}>{s.slice(3,-4)}</em>;
    if (s.startsWith('https://') && sourceHost(s)) return <a key={i} href={s} target="_blank" rel="noreferrer">{s}</a>;
    return s;
  });
}

function Text({ story }: { story: Story }) {
  const blocks = articleText(story)
    .split(/\n/).map(s => s.trim()).filter(Boolean);
  return (
    <div className="bt-text">
      {blocks.map((s,i) => {
        if (s.startsWith('## ')) return <h3 key={i}>{inline(s.slice(3))}</h3>;
        const plain = s.replace(/<\/?[bi]>/g,'');
        if (/^(Đánh giá (tin tức|tác động)|Nhận xét|Giá như nào|Tin tức trong ngày|Chỉ số kinh tế)[^:]{0,64}:/i.test(plain)) {
          const [heading, ...tail] = s.split(':');
          const detail = tail.join(':').replace(/^<\/b>/,'').trim();
          return <section key={i} className={plain.startsWith('Đánh giá') ? 'bt-assessment' : ''}>
            <h3>{heading.replace(/<\/?b>/g,'').replace('Giá như nào','Diễn biến giá')}</h3>
            {detail && <p>{inline(detail)}</p>}
          </section>;
        }
        return <p key={i}>{inline(s)}</p>;
      })}
    </div>
  );
}

function Meta({story}: {story: Story}) {
  return <div className="bt-meta">
    <span className={'bt-'+story.topic}>{topics[story.topic]}</span>
    <time dateTime={story.date}>{day(story.date)}{story.time && ' · '+story.time}</time>
  </div>;
}

function Reader({ story, all, close, open }: {
  story: Story; all: Story[]; close: () => void; open: (event: MouseEvent, s: Story) => void;
}) {
  const related = all.filter(s => s.date === story.date && s.slug !== story.slug);
  return <>
    <button className="bt-back" onClick={close}>← Tất cả bản tin</button>
    <div className="bt-reader">
      <article>
        <Meta story={story}/>
        <h1>{story.title}</h1>
        <div className="bt-note">Bản lưu ngày {day(story.date)} · Nhận định tại thời điểm viết</div>
        <Text story={story}/>
        {!story.sources.length && <p className="bt-note">Bản gốc không ghi nguồn tham khảo riêng.</p>}
        {story.sources.length > 0 && <div className="bt-sources"><h3>Nguồn tham khảo</h3>
          {story.sources.map((text,i) => {
            const host = sourceHost(text);
            return host ? <a href={text} key={i} target="_blank" rel="noreferrer">{host} ↗ <span>{text}</span></a> : <div key={i}>{text}</div>;
          })}
        </div>}
        <button className="bt-back" onClick={close}>← Quay lại danh sách</button>
      </article>
      <aside>
        <Cover topic={story.topic}/>
        {story.review && <div className="bt-verdict"><small>ĐÁNH GIÁ TIN TỨC</small><strong>{story.review}</strong></div>}
        <h2>Bản tin cùng ngày</h2>
        {related.map(s=><a className="bt-related" key={s.slug} href={storyUrl(s)} onClick={e=>open(e,s)}>
          <Meta story={s}/><h3>{s.title}</h3>
        </a>)}
      </aside>
    </div>
  </>;
}

function List({stories,active}: {stories: Story[];active: boolean}) {
  const index = useMemo(()=>indexStories(stories),[stories]);
  const [filters,setFilters] = useState<Filters>(initialFilters);
  const [limit,setLimit] = useState(pageSize);
  const [slug,setSlug] = useState('');
  const dates = [...new Set(stories.map(s=>s.date))];
  const results = filterStories(index,filters);
  const story = stories.find(s=>s.slug===slug);

  useEffect(()=>{
    if (!active) return;
    function sync() {
      const params = new URLSearchParams(window.location.search);
      const current = params.get('tab') === 'ban-tin' ? params.get('bai') || '' : '';
      setSlug(current);
      if (!current && window.location.hash.startsWith('#loc=')) {
        const state = new URLSearchParams(window.location.hash.slice(1));
        setFilters({
          term: state.get('q') || '', topic: state.get('topic') || '',
          date: state.get('day') || '', type: state.get('type') || '',
        });
        setLimit(Math.min(stories.length, Math.max(pageSize, Number(state.get('limit')) || pageSize)));
      }
    }
    sync();
    window.addEventListener('popstate',sync);
    return ()=>window.removeEventListener('popstate',sync);
  },[active,stories.length]);

  function update(change: Partial<Filters>) {
    if (window.location.hash.startsWith('#loc=')) window.history.replaceState({tab:'ban-tin'},'',url);
    setFilters({...filters,...change});
    setLimit(pageSize);
  }

  function open(event: MouseEvent, s: Story) {
    if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    if (!story) {
      // Preserve a filtered list on Back, including a full static-page remount.
      const state = new URLSearchParams({
        loc: '1', q: filters.term, topic: filters.topic, day: filters.date,
        type: filters.type, limit: String(limit),
      });
      window.history.replaceState({tab:'ban-tin'},'',url+'#'+state);
    }
    window.history.pushState({tab:'ban-tin'},'',storyUrl(s));
    setSlug(s.slug);
    window.scrollTo({top:0,behavior:'instant'});
  }

  function close() {
    window.history.replaceState({tab:'ban-tin'},'',url);
    setSlug('');
    window.scrollTo({top:0,behavior:'instant'});
  }

  if (story) return <Reader story={story} all={stories} open={open} close={close}/>;
  if (slug) return <div><p>Không tìm thấy bài trong kho bản tin.</p><button className="bt-back" onClick={close}>← Tất cả bản tin</button></div>;

  const [lead,...rest] = results;
  const narrowed = !!(filters.date || filters.term || filters.topic || filters.type);
  return <>
    <header className="bt-mast">
      <div>
        <div className="bt-eyebrow">SIM REPORT &nbsp; / &nbsp; LƯU TRỮ 2026</div>
        <h1>Bản tin kim loại</h1>
      </div>
      <div className="bt-stats"><strong>{stories.length} bài · {dates.length} ngày</strong>
        <span>{day(dates[dates.length-1])} – {day(dates[0])}</span>
      </div>
    </header>
    <div className="bt-controls">
      <div role="group" aria-label="Chuyên mục" className="bt-navigation">
        {[['','Tất cả'],...Object.entries(topics)].map(([key,name])=>
          <button type="button" key={key} aria-pressed={filters.topic===key} onClick={()=>update({topic:key})}>{name}</button>)}
      </div>
      <div className="bt-tools">
        <label className="bt-search">
          <svg width="17" height="17" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><circle cx="8.5" cy="8.5" r="6.2"/><path d="m13 13 5 5"/></svg>
          <input type="search" aria-label="Tìm trong bản tin" placeholder="Tìm tin, nguồn…" value={filters.term} onChange={e=>update({term:e.target.value})}/>
        </label>
        <select value={filters.date} aria-label="Ngày lưu" onChange={e=>update({date:e.target.value})}>
          <option value="">Tất cả ngày</option>
          {dates.map(date=><option key={date} value={date}>{day(date)}</option>)}
        </select>
        <select value={filters.type} aria-label="Loại nhận định" onChange={e=>update({type:e.target.value})}>
          <option value="">Mọi nội dung</option><option value="review">Đánh giá tin tức</option><option value="impact">Đánh giá tác động</option>
        </select>
      </div>
    </div>
    {narrowed && <div className="bt-matches"><span aria-live="polite">{results.length} bài phù hợp</span>
      <button onClick={()=>update(initialFilters)}>Xóa bộ lọc ×</button></div>}
    {!lead ? <p className="bt-empty">Không có bản tin phù hợp. Hãy thử ngày khác hoặc bỏ bớt điều kiện lọc.</p> :
      <div className={'bt-top'+(rest.length?'':' bt-only')}>
        <a className="bt-feature" href={storyUrl(lead)} onClick={e=>open(e,lead)}>
          <Cover topic={lead.topic}/>
          <Meta story={lead}/><h2>{lead.title}</h2>
          <p>{excerpt(lead)}</p>
          <span className="bt-more">Đọc toàn bài →</span>
        </a>
        {rest.length>0 && <aside>
          <h2>{rest.slice(0,3).every(s=>s.date===lead.date)?'Cùng ngày':'Tin liên quan'}</h2>
          {rest.slice(0,3).map(s=><a className="bt-side" key={s.slug} href={storyUrl(s)} onClick={e=>open(e,s)}>
            <div><Meta story={s}/><h3>{s.title}</h3></div><Cover topic={s.topic}/>
          </a>)}
        </aside>}
      </div>}
    {results.length>4 && <section className="bt-list">
      <h2>Các bản tin trước</h2>
      {results.slice(4,limit).map(s=><a key={s.slug} href={storyUrl(s)} onClick={e=>open(e,s)}>
        <Meta story={s}/>
        <div><h3>{s.title}</h3><p>{excerpt(s)}</p></div>
        <span className="bt-rating">{s.review || (s.topic==='other'?'Vĩ mô':'Diễn biến giá')}</span>
      </a>)}
      {results.length>limit && <button className="bt-load" onClick={()=>setLimit(n=>n+pageSize)}>Xem thêm {Math.min(pageSize,results.length-limit)} bài ↓</button>}
    </section>}
  </>;
}

export default function Bulletins({ active }: { active: boolean }) {
  const [stories,setStories] = useState<Story[]|null>(null);
  const [failed,setFailed] = useState(false);
  useEffect(()=>{
    if (!active || stories || failed) return;
    const controller = new AbortController();
    fetch(path+'ban-tin.json',{signal:controller.signal})
      .then(res=>{if (!res.ok) throw new Error(); return res.json();})
      .then(data=>{if (!Array.isArray(data)||!data.length) throw new Error(); setStories(data);})
      .catch(()=>{if(!controller.signal.aborted)setFailed(true);});
    return ()=>controller.abort();
  },[active,stories,failed]);
  return <main className="bt">
    {stories ? <List stories={stories} active={active}/> : failed ?
      <p role="alert">Chưa tải được bản tin. <button onClick={()=>setFailed(false)}>Thử lại</button></p>
      : <p role="status">Đang mở kho bản tin…</p>}
  </main>;
}
