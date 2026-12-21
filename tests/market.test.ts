import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { articlesFor, codes, sessionDates, windowFor, type Market } from '../app/lib/market.ts';

const data: Market = JSON.parse(readFileSync('public/market.json','utf8'));
const dates = sessionDates(data);

test('LME market feed includes three comparable histories and attributed links', () => {
  assert.ok(dates.length >= 60);
  for (const code of codes) {
    const { daily, news, source } = data[code];
    assert.equal(new URL(source).hostname, 'www.westmetall.com');
    assert.ok(daily.every((d,i) => d.stock >= 0 && d.cash > 0 && d.three > 0 && (!i || daily[i-1].date < d.date)));
    assert.ok(news.every(n => n.source && n.title && n.url.startsWith('https://news.google.com/rss/articles/')));
  }
});

test('a historical session excludes future inventory and uses prior session for the change', () => {
  const day = dates[12];
  const {current, series, delta} = windowFor(data.Cu.daily, day, 7);
  assert.equal(series.length,7);
  assert.equal(current.date,day);
  assert.equal(series.at(-1),current);
  assert.equal(delta,current.stock - series[5].stock);
  assert.equal(windowFor(data.Cu.daily,data.Cu.daily[0].date,7).delta,null);
});

test('news filters exclude later dates and deduplicate across metals', () => {
  const articles = articlesFor(data,'all');
  assert.equal(articles.length,new Set(articles.map(x => x.title.toLowerCase())).size);
  const until = dates[5];
  assert.ok(articlesFor(data,'Al',until).every(x => x.time.slice(0,10) <= until && x.metals.join() === 'Al'));
});
