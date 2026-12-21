"""Build the public market feed. No trading records, API keys or user files are used."""
import json
import re
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone
from email.utils import parsedate_to_datetime
from html import unescape
from pathlib import Path
from urllib.parse import quote, urlparse
from urllib.request import Request, urlopen
from xml.etree import ElementTree

TARGET = Path(__file__).resolve().parents[1] / "public" / "market.json"
VN = timezone(timedelta(hours=7))
METALS = {"Cu": ("Copper", "đồng"), "Al": ("Aluminium", "nhôm"), "Zn": ("Zinc", "kẽm")}
TODAY = datetime.now(VN).date()


def download(url):
    with urlopen(Request(url, headers={"User-Agent": "SIM Report market dashboard/1.0"}), timeout=14) as response:
        return response.read(3_000_000).decode("utf-8")


def prices(html, name):
    if f"LME {name} stock" not in html:
        raise ValueError("Wrong market table")
    rows = {}
    for row in re.findall(r"<tr\b[^>]*>(.*?)</tr>", html, re.S | re.I):
        cells = [s.strip() for s in re.findall(r"<td\b[^>]*>([^<]*)</td>", row, re.I)]
        if len(cells) != 4:
            continue
        try:
            day = datetime.strptime(cells[0], "%d. %B %Y").date()
            cash, three, stock = [float(value.replace(",", "")) for value in cells[1:]]
        except ValueError:
            continue
        if day <= TODAY and 0 < cash < 1e6 and 0 < three < 1e6 and 0 <= stock < 1e8:
            rows[day.isoformat()] = dict(date=day.isoformat(), cash=cash, three=three, stock=stock)
    if not rows:
        raise ValueError("Missing daily settlements")
    return rows


def headlines(code, lang):
    name, label = METALS[code]
    if lang == "vi":
        term, region = f'"giá {label}" LME when:30d', "hl=vi&gl=VN&ceid=VN:vi"
    else:
        term, region = f"LME {name} when:30d", "hl=en-US&gl=US&ceid=US:en"
    xml = download("https://news.google.com/rss/search?q=" + quote(term) + "&" + region)
    items = []
    for el in ElementTree.fromstring(xml).iter("item"):
        source = el.findtext("source", "").strip()
        title = unescape(el.findtext("title", "")).removesuffix(" - " + source).strip()
        url = el.findtext("link", "")
        if not source or not title or not url.startswith("https://news.google.com/rss/articles/"):
            continue
        if urlparse(url).netloc != "news.google.com":
            continue
        keywords = [name.lower(), "aluminum" if code == "Al" else name.lower(), label]
        if not any(k in title.lower() for k in keywords):
            continue
        try:
            date = parsedate_to_datetime(el.findtext("pubDate", "")).astimezone(VN)
        except (TypeError, ValueError, OverflowError):
            continue
        if date > datetime.now(VN):
            continue
        items.append(dict(title=title, source=source, url=url, time=date.isoformat(timespec="minutes"), lang=lang))
    return items


def build(code, previous):
    name = METALS[code][0]
    source = "https://www.westmetall.com/en/markdaten.php?action=table&field=LME_" + code + "_cash"
    daily = {x["date"]: x for x in previous.get("daily", [])}
    try:
        daily.update(prices(download(source), name))
        if len(daily) < 61:
            daily.update(prices(download(source + "&year=" + str(TODAY.year - 1)), name))
    except Exception as exc:
        print(code, "market table:", exc)
    articles = previous.get("news", []).copy()
    for lang in ["vi", "en"]:
        try:
            articles.extend(headlines(code, lang))
        except Exception as exc:
            print(code, lang, "RSS:", exc)
    seen = set()
    news = []
    for item in sorted(articles, key=lambda x: x["time"], reverse=True):
        key = " ".join(item["title"].lower().split())
        if key not in seen and item["url"] not in seen:
            seen.update([key, item["url"]])
            news.append(item)
    if not daily:
        raise ValueError("No inventory history for " + name)
    print(code, max(daily), len(daily), "sessions,", len(news), "headlines")
    return dict(source=source, daily=[daily[k] for k in sorted(daily)[-90:]], news=news[:45])


if __name__ == "__main__":
    old = json.loads(TARGET.read_text("utf-8")) if TARGET.exists() else {}
    with ThreadPoolExecutor(3) as pool:
        data = dict(zip(METALS, pool.map(lambda code: build(code, old.get(code, {})), METALS)))
    TARGET.write_text(json.dumps(data, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
