'use client';

import { useEffect, useState } from 'react';
import { articlesFor, codes, metals, sessionDates, windowFor, type Day, type Market, type Metal } from '../lib/market';
import './market.css';

const price = new Intl.NumberFormat('vi-VN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const volume = new Intl.NumberFormat('vi-VN');
const change = new Intl.NumberFormat('vi-VN', { signDisplay: 'exceptZero', maximumFractionDigits: 2 });
const dateLabel = (iso: string) => iso.split('-').reverse().join('/');
const short = (iso: string) => dateLabel(iso).slice(0, 5);

function Trend({ series, code }: { series: Day[]; code: Metal }) {
  const [focus, setFocus] = useState<number | null>(null);
  const stocks = series.map(p => p.stock);
  const low = Math.min(...stocks);
  const high = Math.max(...stocks);
  const xs = series.map((_, i) => 3 + 314 * i / Math.max(1, series.length - 1));
  const ys = stocks.map(stock => high === low ? 42 : 78 - 71 * (stock - low) / (high - low));
  const points = xs.map((x, i) => x + ',' + ys[i]).join(' ');
  const i = Math.min(focus ?? series.length - 1, series.length - 1);
  const grad = 'market-' + code;
  return (
    <div className="mk-trend">
      <svg viewBox="0 0 320 86" preserveAspectRatio="none" role="img"
        aria-label={`Tồn kho ${metals[code]} trong ${series.length} phiên, thấp nhất ${volume.format(low)}, cao nhất ${volume.format(high)} tấn`}
        onPointerMove={event => {
          const rect = event.currentTarget.getBoundingClientRect();
          setFocus(Math.round(Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width)) * (series.length - 1)));
        }} onPointerLeave={() => setFocus(null)}>
        <defs>
          <linearGradient id={grad} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="currentColor" stopOpacity=".24" />
            <stop offset="100%" stopColor="currentColor" stopOpacity=".015" />
          </linearGradient>
        </defs>
        <path d="M3 8H317 M3 43H317 M3 78H317" stroke="#dbe3de" strokeDasharray="3 4" />
        <polygon points={`3,86 ${points} ${xs.at(-1)},86`} fill={`url(#${grad})`} />
        <polyline points={points} fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinejoin="round" />
        <circle cx={xs[i]} cy={ys[i]} r="3.7" fill="currentColor" stroke="white" strokeWidth="1.4" />
      </svg>
      <div><span>{short(series[0].date)}</span>
        <strong>{focus !== null ? short(series[i].date) + ' · ' + volume.format(stocks[i]) + ' t' : series.length + ' phiên'}</strong>
        <span>{short(series[series.length - 1].date)}</span>
      </div>
    </div>
  );
}

function Board({ data, onAnalyse, onBulletins }: { data: Market; onBulletins: () => void; onAnalyse: (date: string) => void }) {
  const dates = sessionDates(data);
  const [selected, setSelected] = useState('');
  const [range, setRange] = useState(30);
  const [filter, setFilter] = useState<Metal | 'all'>('all');
  const [limit, setLimit] = useState(6);
  const date = selected || dates[0];
  const news = articlesFor(data, filter, selected || undefined);
  return (
    <>
      <header className="mk-heading">
        <div>
          <div className="mk-kicker">LME &nbsp; / &nbsp; ĐỒNG · NHÔM · KẼM</div>
          <h1>Thị trường kim loại</h1>
          <p>Cuối phiên <strong>{dateLabel(date)}</strong> · So với phiên liền trước</p>
        </div>
        <div className="mk-actions">
          <select value={selected} aria-label="Chọn phiên giao dịch" onChange={e => { setSelected(e.target.value); setLimit(6); }}>
            <option value="">Phiên mới nhất</option>
            {dates.map(d => <option value={d} key={d}>{dateLabel(d)}</option>)}
          </select>
          <button type="button" onClick={() => onAnalyse(date)}>Phân tích với AI <span aria-hidden="true">↗</span></button>
        </div>
      </header>
      <div className="mk-bar">
        <h2>Tồn kho LME <small>(tấn)</small></h2>
        <div className="mk-toggle" role="group" aria-label="Độ dài biểu đồ">
          {[7, 30, 60].map(n => <button key={n} type="button" aria-pressed={range === n} onClick={() => setRange(n)}>{n} phiên</button>)}
        </div>
      </div>
      <div className="mk-grid">
        {codes.map(code => {
          const { current, delta, series } = windowFor(data[code].daily, date, range);
          return (
            <article key={code} className={'mk-card mk-' + code}>
              <div className="mk-name"><b>{code}</b><h3>{metals[code]}</h3>
                <a href={data[code].source} target="_blank" rel="noreferrer">Westmetall ↗</a>
              </div>
              <div className="mk-stock"><strong>{volume.format(current.stock)}</strong>
                {delta !== null && <span className={delta < 0 ? 'negative' : ''}>{change.format(delta)} t</span>}
              </div>
              <Trend key={date + range} series={series} code={code} />
              <dl>
                <div><dt>Giá giao ngay</dt><dd>{price.format(current.cash)}</dd></div>
                <div><dt>Giá 3 tháng</dt><dd>{price.format(current.three)}</dd></div>
                <div><dt>Chênh lệch</dt><dd>{change.format(current.cash - current.three)}</dd></div>
              </dl>
            </article>
          );
        })}
      </div>
      <p className="mk-foot">Giá tính bằng USD/tấn. Chênh lệch bằng giá giao ngay trừ giá kỳ hạn 3 tháng. Dữ liệu theo phiên, không theo thời gian thực.</p>
      <section className="mk-news">
        <div className="mk-bar">
          <h2>{selected ? 'Tin đến ' + dateLabel(date) : 'Tin thị trường mới nhất'}</h2>
          <div className="mk-news-controls">
            <button className="mk-archive-link" type="button" onClick={onBulletins}>Bản tin phân tích 06–08/2026 →</button>
            <div className="mk-toggle" role="group" aria-label="Lọc tin theo kim loại">
            {(['all', ...codes] as const).map(m => <button key={m} type="button" aria-pressed={filter === m}
              onClick={() => { setFilter(m); setLimit(6); }}>{m === 'all' ? 'Tất cả' : metals[m]}</button>)}
          </div>
          </div>
        </div>
        {news.slice(0, limit).map(item =>
          <a key={item.url} href={item.url} className="mk-story" target="_blank" rel="noreferrer">
            <time dateTime={item.time}>{short(item.time.slice(0, 10))} · {item.time.slice(11, 16)}</time>
            <span className="mk-tags">{item.metals.map(m => <b key={m} className={'mk-' + m}>{m}</b>)}</span>
            <strong>{item.title}</strong><span className="mk-source">{item.source} ↗</span>
          </a>)}
        {!news.length && <p>Chưa có tin lưu cho giai đoạn này. Chọn phiên gần hơn hoặc mở Tin tức AI để tra cứu.</p>}
        <div className="mk-bottom">
          <span>Tổng hợp qua Google News · Giờ Việt Nam</span>
          {news.length > limit && <button type="button" onClick={() => setLimit(n => n + 6)}>Xem thêm tin ↓</button>}
        </div>
      </section>
    </>
  );
}

export default function MarketDashboard({ onAnalyse, onBulletins }: { onBulletins: () => void; onAnalyse: (date: string) => void }) {
  const [data, setData] = useState<Market | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    fetch((process.env.NEXT_PUBLIC_BASE_PATH || '') + '/market.json', { signal: controller.signal, cache: 'no-cache' })
      .then(response => {
        if (!response.ok) throw new Error('Market data unavailable');
        return response.json() as Promise<Market>;
      })
      .then(feed => {
        if (!sessionDates(feed).length) throw new Error('Empty sessions');
        setData(feed);
      })
      .catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, [attempt]);

  return (
    <main className="market-board">
      {data ? <Board data={data} onAnalyse={onAnalyse} onBulletins={onBulletins} /> : failed ?
        <p role="alert">Chưa tải được dữ liệu thị trường. <button type="button" onClick={() => { setFailed(false); setAttempt(n => n + 1); }}>Thử lại</button></p>
        : <p role="status">Đang tải dữ liệu thị trường…</p>}
    </main>
  );
}
