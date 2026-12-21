import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { excerpt, initialFilters, filterStories, indexStories, sourceHost, type Story } from '../app/lib/bulletins.ts';

const data: Story[] = JSON.parse(readFileSync('public/ban-tin.json','utf8'));
const index = indexStories(data);
test('archive has public article fields only, with one stable link per bulletin',()=>{
  assert.equal(data.length,151);
  assert.equal(new Set(data.map(x=>x.slug)).size,151);
  assert.equal(new Set(data.map(x=>x.date)).size,43);
  for(const item of data) {
    assert.deepEqual(Object.keys(item).sort(),['body','date','review','slug','sources','time','title','topic']);
    assert.ok(excerpt(item).length>4,item.slug);
    assert.doesNotMatch(excerpt(item), /\[\/?TITLE\]|<\/?[bi]>/);
    assert.match(item.slug,/^2026-\d\d-\d\d-(cu|al|zn|other)(-2)?$/);
  }
});
test('review filter, both 15 July editions and accent-free search',()=>{
  const reviews = filterStories(index,{...initialFilters,type:'review'});
  assert.equal(reviews.length,114);
  assert.equal(new Set(reviews.map(s=>s.date)).size,37);
  assert.equal(filterStories(index,{...initialFilters,date:'2026-07-15',topic:'cu',term:'dong'}).length,2);
  assert.equal(filterStories(index,{...initialFilters,type:'impact'}).length,16);
  assert.equal(filterStories(index,{...initialFilters,topic:'other',type:'review'}).length,0);
});
test('6 July topics follow report text and linked price sources',()=>{
  const copper = data.find(x=>x.slug==='2026-07-06-cu')!;
  const aluminium = data.find(x=>x.slug==='2026-07-06-al')!;
  assert.match(copper.body,/BÁO CÁO ĐỒNG/);
  assert.match(copper.sources.join(' '),/LME_Cu_cash/);
  assert.match(aluminium.body,/BÁO CÁO NHÔM/);
  assert.match(aluminium.sources.join(' '),/LME_Al_cash/);
});
test('plain citations remain text and only secure links are rendered',()=>{
  assert.equal(sourceHost('Reuters, Bloomberg'),'');
  assert.equal(sourceHost('javascript:fake()'),'');
  assert.equal(sourceHost('https://www.lme.com/'),'lme.com');
});
