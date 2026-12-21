'use client';

import { ReactNode, type Ref, useImperativeHandle, useState } from 'react';
import {
  generateDailyNewsReport,
  generateLatestReutersUpdate,
  type GroundedNewsResult,
} from '../lib/news-report.ts';
import './news-report.css';

function bangkokIsoDate(date = new Date()) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Bangkok',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

function previousIsoDate(value: string) {
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  date.setUTCDate(date.getUTCDate() - 1);
  return date.toISOString().slice(0, 10);
}

function cleanUrl(value: string) {
  return value.replace(/[.,;:]+$/, '');
}

function renderInlineMarkup(line: string): ReactNode[] {
  return line
    .split(/(<b>.*?<\/b>|\*\*.*?\*\*|\[[^\]]+\]\(https?:\/\/[^)]+\)|https?:\/\/[^\s<>]+)/g)
    .filter(Boolean)
    .map((part, index) => {
      const htmlBold = part.match(/^<b>(.*?)<\/b>$/);
      if (htmlBold) return <strong key={`${part}-${index}`}>{htmlBold[1]}</strong>;
      const markdownBold = part.match(/^\*\*(.*?)\*\*$/);
      if (markdownBold) return <strong key={`${part}-${index}`}>{markdownBold[1]}</strong>;
      const markdownLink = part.match(/^\[([^\]]+)\]\((https?:\/\/[^)]+)\)$/);
      if (markdownLink) {
        return <a key={`${part}-${index}`} href={markdownLink[2]} target="_blank" rel="noreferrer">{markdownLink[1]}</a>;
      }
      if (/^https?:\/\//.test(part)) {
        const uri = cleanUrl(part);
        const suffix = part.slice(uri.length);
        return (
          <span key={`${part}-${index}`}>
            <a href={uri} target="_blank" rel="noreferrer">{uri}</a>{suffix}
          </span>
        );
      }
      return part;
    });
}

function renderProseLine(line: string) {
  const labelled = line.match(/^(Nhôm|Đồng|Kẽm|Reuters|Nguồn|Hỗ trợ gần|Hỗ trợ sâu|Kháng cự gần|Kháng cự mạnh):\s*(.*)$/i);
  if (!labelled) return renderInlineMarkup(line);
  return <><strong>{labelled[1]}:</strong>{labelled[2] ? <> {renderInlineMarkup(labelled[2])}</> : null}</>;
}

function markdownCells(line: string) {
  return line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((cell) => cell.trim());
}

function isTableDivider(line: string) {
  const cells = markdownCells(line);
  return cells.length > 0 && cells.every((cell) => /^:?-{3,}:?$/.test(cell));
}

function ReportBody({ text }: { text: string }) {
  const lines = text.split(/\r?\n/);
  const blocks: ReactNode[] = [];

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index].trim();
    if (!line) {
      blocks.push(<div className="news-spacer" key={`space-${index}`} aria-hidden="true" />);
      continue;
    }

    if (line.startsWith('|') && index + 1 < lines.length && isTableDivider(lines[index + 1].trim())) {
      const headers = markdownCells(line);
      const rows: string[][] = [];
      index += 2;
      while (index < lines.length && lines[index].trim().startsWith('|')) {
        rows.push(markdownCells(lines[index].trim()));
        index += 1;
      }
      index -= 1;
      blocks.push(
        <div className="news-table-scroll" key={`table-${index}`}>
          <table className="news-summary-table">
            <thead><tr>{headers.map((header, cellIndex) => <th key={`${header}-${cellIndex}`}>{renderInlineMarkup(header)}</th>)}</tr></thead>
            <tbody>{rows.map((row, rowIndex) => (
              <tr key={`row-${rowIndex}`}>{row.map((cell, cellIndex) => <td key={`${cell}-${cellIndex}`}>{renderInlineMarkup(cell)}</td>)}</tr>
            ))}</tbody>
          </table>
        </div>,
      );
      continue;
    }

    const title = line.match(/^\[TITLE\](.*?)\[\/TITLE\]$/i);
    if (title) {
      blocks.push(<h2 key={`title-${index}`}>{title[1]}</h2>);
      continue;
    }
    if (/^-{3,}$/.test(line)) {
      blocks.push(<hr key={`rule-${index}`} />);
      continue;
    }
    if (/^Nguồn(?: tin| link cho toàn bộ)?:?$/i.test(line)) {
      blocks.push(<h3 key={`source-${index}`}>{line}</h3>);
      continue;
    }
    if (/^\d+\.\s+/.test(line)) {
      blocks.push(<h3 className="news-numbered-title" key={`numbered-${index}`}>{renderInlineMarkup(line)}</h3>);
      continue;
    }
    if (/^(Tác động|Kết luận giao dịch theo tin Reuters):?$/i.test(line)) {
      blocks.push(<h3 className="news-section-title" key={`section-${index}`}>{line.replace(/:$/, '')}</h3>);
      continue;
    }
    if (/^(?:\*|-|•)\s+/.test(line)) {
      blocks.push(<p className="news-bullet" key={`bullet-${index}`}>{renderInlineMarkup(line.replace(/^(?:\*|-|•)\s+/, ''))}</p>);
      continue;
    }
    blocks.push(<p key={`line-${index}`}>{renderProseLine(line)}</p>);
  }

  return <div className="news-report-body">{blocks}</div>;
}

function ResultPanel({ result, onCopy }: { result: GroundedNewsResult; onCopy: () => void }) {
  const generatedAt = new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Bangkok',
    dateStyle: 'short',
    timeStyle: 'medium',
  }).format(new Date(result.generatedAt));

  return (
    <section className="news-result-card" aria-labelledby="news-result-title">
      <div className="news-result-heading">
        <div>
          <span>BÁO CÁO ĐÃ GROUNDING</span>
          <h1 id="news-result-title">Kết quả phân tích</h1>
          <p>Tạo lúc {generatedAt} · {result.sources.length} nguồn xác nhận</p>
        </div>
        <button type="button" onClick={onCopy}>Sao chép báo cáo</button>
      </div>

      {!result.usedTimeFilter && (
        <div className="news-notice warning">
          Model hiện tại không nhận bộ lọc ngày ở cấp API; hệ thống đã tìm lại bằng Google Search và khóa ngày nghiêm ngặt trong prompt.
        </div>
      )}

      <ReportBody text={result.text} />

      {!!result.sources.length && (
        <div className="news-sources">
          <div>
            <span>ĐỐI CHIẾU NGUỒN</span>
            <h2>Nguồn AI đã sử dụng</h2>
          </div>
          <ol>
            {result.sources.map((source) => (
              <li key={source.uri}>
                <a href={source.uri} target="_blank" rel="noreferrer">
                  <strong>{source.title}</strong>
                  <small>{source.uri}</small>
                </a>
              </li>
            ))}
          </ol>
        </div>
      )}

      {!!result.queries.length && (
        <details className="news-queries">
          <summary>Truy vấn Google Search đã dùng</summary>
          <ul>{result.queries.map((query) => <li key={query}>{query}</li>)}</ul>
        </details>
      )}

      {result.searchEntryPointHtml && (
        <iframe
          className="news-search-entry"
          title="Gợi ý tìm kiếm của Google"
          srcDoc={result.searchEntryPointHtml}
          sandbox="allow-popups allow-popups-to-escape-sandbox"
        />
      )}
    </section>
  );
}

export default function NewsTool({ onOpenSettings, dateRef }: { onOpenSettings: () => void; dateRef?: Ref<(date: string) => void> }) {
  const today = bangkokIsoDate();
  const [fromDate, setFromDate] = useState(previousIsoDate(today));
  const [toDate, setToDate] = useState(today);
  const [includeEconomicCalendar, setIncludeEconomicCalendar] = useState(true);
  const [activeRequest, setActiveRequest] = useState<'daily' | 'latest' | null>(null);
  const [result, setResult] = useState<GroundedNewsResult | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useImperativeHandle(dateRef, () => (date: string) => {
    setFromDate(date);
    setToDate(date);
    setError('');
  }, []);

  const runDailyReport = async () => {
    setError('');
    setNotice('');
    setActiveRequest('daily');
    try {
      setResult(await generateDailyNewsReport(fromDate, toDate, includeEconomicCalendar));
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Không thể tạo báo cáo tin tức.');
    } finally {
      setActiveRequest(null);
    }
  };

  const runLatestReuters = async () => {
    setError('');
    setNotice('');
    setActiveRequest('latest');
    try {
      setResult(await generateLatestReutersUpdate());
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Không thể cập nhật Reuters.');
    } finally {
      setActiveRequest(null);
    }
  };

  const copyReport = async () => {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.text);
      setNotice('Đã sao chép toàn bộ báo cáo.');
      window.setTimeout(() => setNotice(''), 1800);
    } catch {
      setError('Trình duyệt không cho phép sao chép. Hãy chọn nội dung và nhấn Ctrl/Cmd+C.');
    }
  };

  const isLoading = activeRequest !== null;

  return (
    <main className="news-page">
      <section className="news-hero">
        <div>
          <span className="news-eyebrow">LME INTELLIGENCE · GOOGLE SEARCH GROUNDING</span>
          <h1>Tin tức AI cho desk kim loại</h1>
          <p>
            Chọn khoảng ngày, AI đã chọn tự tìm nguồn, kiểm tra mốc thời gian và đánh giá tác động lên Đồng, Nhôm, Kẽm.
            Không có nguồn grounding thì website không xuất báo cáo.
          </p>
        </div>
        <div className="news-live-card">
          <span className="news-live-dot" aria-hidden="true" />
          <div><strong>Tìm kiếm web thời gian thực</strong><small>Dùng API Key và model đã lưu trên trình duyệt</small></div>
        </div>
      </section>

      <section className="news-command-grid" aria-label="Điều khiển tìm kiếm tin tức">
        <article className="news-command-card primary">
          <div className="news-card-index">01</div>
          <div className="news-card-copy">
            <span>BÁO CÁO THEO KHOẢNG NGÀY</span>
            <h2>Đồng · Nhôm · Kẽm LME</h2>
            <p>Output đúng mẫu desk: giá official/intraday, tin theo driver, nhận xét, kịch bản kỹ thuật, nguồn và lịch kinh tế.</p>
          </div>

          <div className="news-date-grid">
            <label>
              <span>Từ ngày</span>
              <input type="date" value={fromDate} max={toDate} onChange={(event) => setFromDate(event.target.value)} />
            </label>
            <label>
              <span>Đến ngày</span>
              <input type="date" value={toDate} min={fromDate} max={today} onChange={(event) => setToDate(event.target.value)} />
            </label>
          </div>

          <label className="news-calendar-check">
            <input
              type="checkbox"
              checked={includeEconomicCalendar}
              onChange={(event) => setIncludeEconomicCalendar(event.target.checked)}
            />
            <span><strong>Kèm lịch kinh tế</strong><small>Thực tế · dự báo · kỳ trước · giờ công bố Việt Nam</small></span>
          </label>

          <button className="news-run-button" type="button" onClick={() => void runDailyReport()} disabled={isLoading}>
            {activeRequest === 'daily' ? 'AI đang tìm và đánh giá…' : 'Tìm kiếm & tạo báo cáo'}
          </button>
        </article>

        <article className="news-command-card urgent">
          <div className="news-card-index">02</div>
          <div className="news-card-copy">
            <span>QUÉT NHANH REUTERS</span>
            <h2>Tin quan trọng mới nhất</h2>
            <p>
              Một lần bấm để xếp hạng Đồng–Nhôm–Kẽm, lập bảng tác động và phân tích các driver Reuters mới quan trọng nhất.
            </p>
          </div>

          <div className="news-priority-list">
            <span><b>01</b> Thời gian xuất bản gần nhất</span>
            <span><b>02</b> Nguồn Reuters xác nhận</span>
            <span><b>03</b> Tác động giao dịch rõ ràng</span>
          </div>

          <button className="news-urgent-button" type="button" onClick={() => void runLatestReuters()} disabled={isLoading}>
            {activeRequest === 'latest' ? 'Đang quét Reuters…' : 'Cập nhật tin quan trọng'}
          </button>
          <small className="news-speed-note">Ưu tiên tốc độ và độ chính xác; bỏ qua tin thứ yếu.</small>
        </article>
      </section>

      <section className="news-api-strip">
        <span>AI</span>
        <p>Chức năng này dùng API Key của nhà cung cấp đã chọn được lưu ở phần Đọc ảnh.</p>
        <button type="button" onClick={onOpenSettings}>Mở cấu hình API</button>
      </section>

      {error && <div className="news-notice error" role="alert">{error}</div>}
      {activeRequest && (
        <div className="news-loading" role="status" aria-live="polite">
          <span aria-hidden="true" />
          <div>
            <strong>{activeRequest === 'latest' ? 'Đang tìm Reuters mới nhất' : 'Đang đối chiếu giá, tin tức và nguồn'}</strong>
            <small>AI đang sử dụng tìm kiếm web. Vui lòng giữ trang mở.</small>
          </div>
        </div>
      )}

      {result && <ResultPanel result={result} onCopy={() => void copyReport()} />}
      {notice && <div className="news-toast" role="status">{notice}</div>}
    </main>
  );
}
