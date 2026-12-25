// Public 60s instance listed in https://60s-api.apifox.cn/7306811m0
const Daily = (() => {
  'use strict';
  const API = 'https://60s.zellon.top/v2/';
  const routes = {
    world: '60s',
    hot: 'weibo',
    bing: 'bing',
    rates: 'exchange-rate',
    toutiao: 'toutiao',
    zhihu: 'zhihu',
    history: 'today-in-history',
    it: 'it-news',
    hn: 'hacker-news/top',
    movies: 'douban/weekly/movie',
  };
  const ids = Object.keys(routes);
  const prefix = 'zhaowen:1:' + new URL('.', location.href).pathname + ':';
  const fallback = new Map();
  const requests = new Map();
  const failures = new Set(['timeout', 'empty', 'network', 'interrupted']);
  const pad = (n) => String(n).padStart(2, '0');
  const dayKey = (d = new Date()) => [d.getFullYear(), pad(d.getMonth() + 1), pad(d.getDate())].join('-');
  const object = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);
  const array = (x) => (Array.isArray(x) ? x : [x]);
  const money = (s) => /^[A-Z]{3}$/.test(s);
  const positive = (n) => Number.isFinite(n) && n > 0;
  const number = (x) => (typeof x === 'number' || typeof x === 'string' ? Number(x) : NaN);

  function clean(...values) {
    for (const v of values) {
      if (typeof v !== 'string' && typeof v !== 'number') continue;
      const s = String(v)
        .replace(/<[^>]*>/g, '')
        .replace(/&nbsp;/gi, ' ')
        .replace(/&amp;/gi, '&')
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/\s+/g, ' ')
        .trim();
      if (s && s !== 'null' && s !== 'undefined') return s;
    }
    return '';
  }
  function url(...values) {
    for (let value of values) {
      if (typeof value !== 'string' || !value.trim()) continue;
      if (value.startsWith('//')) value = 'https:' + value;
      try {
        const u = new URL(value);
        if (['https:', 'http:'].includes(u.protocol) && !u.username && !u.password) return u.href;
      } catch {
        /* Non-absolute links and malformed URLs are omitted. */
      }
    }
    return '';
  }
  function rows(data) {
    if (Array.isArray(data)) return data;
    if (!object(data)) return typeof data === 'string' ? [data] : [];
    for (const key of [
      'news',
      'items',
      'list',
      'movies',
      'events',
      'results',
      'articles',
      'topics',
      'questions',
      'stories',
      'hot',
      'data',
    ]) {
      const item = data[key];
      if (Array.isArray(item)) return item;
      if (object(item)) {
        if (item.title || item.name) return [item];
        return Object.values(item).filter((v) => object(v));
      }
      if (typeof item === 'string') return item.split('\n');
    }
    if (data.title || data.name || data.content || data.word) return [data];
    return Object.entries(data)
      .filter(([key]) => /^\d+$/.test(key))
      .map(([, v]) => v);
  }
  function wallpaper(raw) {
    const item = array(raw).find(object) || {};
    const cover = url(item.cover, item.url, item.image?.url, item.image, item.src, item.cover_4k);
    if (!cover) return [];
    const credit = clean(item.copyright, item.credit);
    const place = credit.split(/[（(]?©/)[0].trim();
    const title = clean(place, item.headline, item.title, '必应每日壁纸');
    const detail = [
      ...new Set(
        [item.title, item.headline, item.description, item.main_text]
          .map((x) => clean(x))
          .filter((x) => x && x !== title)
      ),
    ].join('\n');
    return [
      {
        title,
        cover,
        detail,
        credit: credit
          .replace(place, '')
          .replace(/^[（(]|[）)]$/g, '')
          .trim(),
        url: url(item.cover_4k, item.uhd, cover),
      },
    ];
  }
  function exchange(raw) {
    let data = Array.isArray(raw) && raw[0]?.rates ? raw[0] : raw;
    const base = clean(data.base_code, data.base, data.base_currency, 'CNY').toUpperCase();
    const entries = data.rates ?? data.conversion_rates ?? data.items ?? data.list ?? data;
    const rates = new Map();
    if (!money(base)) return [];
    const list = Array.isArray(entries)
      ? entries
      : Object.entries(entries).map(([currency, r]) => ({ currency, rate: r?.rate ?? r }));
    for (const r of list) {
      if (!object(r)) continue;
      const code = clean(r.currency, r.symbol, r.code, r.name).toUpperCase();
      const rate = number(r.rate ?? r.value);
      if (money(code) && positive(rate) && !['MSG', 'URL'].includes(code)) rates.set(code, rate);
    }
    rates.set(base, 1);
    return rates.size > 1 ? [...rates].map(([title, rate]) => ({ title, rate })) : [];
  }

  // Missing counts stay absent. A reported zero is a valid value.
  function count(...candidates) {
    for (const value of candidates) {
      if (typeof value === 'string' && !/^\d+$/.test(value.trim())) continue;
      const n = number(value);
      if (Number.isSafeInteger(n) && n >= 0) return n;
    }
    return null;
  }
  function hackerPost(entry, item, position) {
    const id = count(entry.id, entry.story_id);
    const rank = count(entry.rank) || position;
    const discussion = id
      ? 'https://news.ycombinator.com/item?id=' + id
      : url(entry.discussion_url, entry.comments_url, entry.comment_url);
    return {
      ...item,
      rank,
      discussion,
      url: item.url || discussion,
      author: clean(entry.author, entry.by, entry.user),
      points: count(entry.score, entry.points),
      comments: count(
        entry.comment_count,
        entry.comments_count,
        entry.commentCount,
        entry.descendants,
        entry.comments
      ),
    };
  }

  // Allow-listed display fields only. Never present a serialized API object or response metadata.
  function normalize(id, raw) {
    if (object(raw) && 'code' in raw && ![0, 200].includes(Number(raw.code))) return [];
    const data = object(raw) && 'data' in raw ? raw.data : raw;
    if (data == null) return [];
    if (id === 'bing') return wallpaper(data);
    if (id === 'rates') return exchange(data);
    const result = [];
    for (const [index, entry] of rows(data).entries()) {
      const v = typeof entry === 'string' ? { title: entry } : entry;
      if (!object(v)) continue;
      let title = clean(
        v.title,
        v.name,
        v.word,
        v.keyword,
        v.text,
        v.content,
        v.subject?.title,
        v.question?.title,
        v.target?.title,
        v.Title,
        id === 'hot' ? v.desc : ''
      );
      if (id === 'world') title = title.replace(/^\d{1,2}(?:、|[.．]\s+)\s*/, '');
      if (!title || /^\d{4}[-/]\d\d?[-/]\d\d?$/.test(title)) continue;
      const detail = clean(
        v.detail,
        v.description,
        v.summary,
        v.desc,
        v.intro,
        v.content,
        v.excerpt,
        v.target?.excerpt
      );
      const item = {
        title,
        detail: detail === title ? '' : detail,
        url: url(v.link, v.url, v.href, v.subject?.url, v.question?.url, v.Url),
      };
      if (id === 'hn') {
        result.push(hackerPost(v, item, index + 1));
        continue;
      }
      if (id === 'history') item.year = clean(v.year).replace(/年$/, '');
      if (id === 'hot' || id === 'toutiao' || id === 'zhihu') {
        item.heat = clean(
          v.hot_value_desc,
          v.hot_value,
          v.hot,
          v.heat,
          v.value,
          v.desc_extr,
          v.detail_text,
          v.HotValue
        );
        item.rank = count(v.rank) || index + 1;
      }
      if (id === 'zhihu' || id === 'toutiao') {
        item.cover = url(v.cover?.url, v.cover, v.image?.url, v.image, v.thumbnail);
      }
      if (id === 'zhihu') {
        item.answers = count(v.answer_cnt, v.answer_count, v.answerCount, v.target?.answer_count);
      }
      if (id === 'movies') {
        const rating = number(
          v.rating?.value ?? v.rating?.average ?? v.rating ?? v.score ?? v.subject?.rating?.average
        );
        item.rating = positive(rating) && rating <= 10 ? rating.toFixed(1) : '';
        item.rank = positive(number(v.rank)) ? number(v.rank) : result.length + 1;
        const original = url(v.cover?.url, v.cover, v.cover_url, v.poster, v.images?.large, v.images?.medium);
        item.cover = url(v.cover_proxy, original);
        item.backup = original;
        item.subtitle = clean(v.card_subtitle, v.subtitle);
      }
      result.push(item);
    }
    return result;
  }

  function read(k) {
    if (fallback.has(k)) return fallback.get(k);
    try {
      return JSON.parse(localStorage.getItem(k));
    } catch {
      return null;
    }
  }
  function write(k, value) {
    try {
      localStorage.setItem(k, JSON.stringify(value));
      fallback.delete(k);
    } catch {
      fallback.set(k, value);
      window.dispatchEvent(new Event('daily:volatile'));
    }
    return value;
  }
  function remove(k) {
    fallback.delete(k);
    try {
      localStorage.removeItem(k);
    } catch {}
  }
  function validItems(id, items) {
    if (!Array.isArray(items) || !items.length) return false;
    return items.every(
      (v) =>
        object(v) &&
        typeof v.title === 'string' &&
        v.title.trim() &&
        ['url', 'cover', 'backup', 'discussion'].every((key) => !v[key] || url(v[key]) === v[key]) &&
        ['detail', 'subtitle', 'year', 'credit', 'heat', 'rating'].every(
          (k) => v[k] === undefined || typeof v[k] === 'string'
        ) &&
        (id !== 'hn' ||
          (Number.isSafeInteger(v.rank) &&
            v.rank > 0 &&
            typeof v.author === 'string' &&
            [v.points, v.comments].every((n) => n === null || (Number.isSafeInteger(n) && n >= 0)))) &&
        (id !== 'zhihu' || v.answers === null || (Number.isSafeInteger(v.answers) && v.answers >= 0)) &&
        (id !== 'bing' || Boolean(v.cover)) &&
        (id !== 'rates' || (items.length > 1 && money(v.title) && positive(v.rate)))
    );
  }
  function getToday(id, day) {
    const key = prefix + id,
      entry = read(key);
    if (entry?.day === day && (validItems(id, entry.items) || failures.has(entry.error))) return entry;
    if (entry) remove(key);
    return null;
  }
  async function load(id, day) {
    const key = prefix + id;
    if (day !== dayKey()) return;
    const cached = getToday(id, day);
    if (cached) return cached;
    if (!navigator.onLine) return { day, error: 'offline' };
    // Reserve before sending. Reloads during a request must not debit a second call.
    write(key, { day, error: 'interrupted' });
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 14000);
    let entry;
    try {
      const res = await fetch(API + routes[id], {
        signal: controller.signal,
        cache: 'no-store',
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
      });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const items = normalize(id, await res.json());
      entry = validItems(id, items) ? { day, items } : { day, error: 'empty' };
    } catch {
      entry = { day, error: controller.signal.aborted ? 'timeout' : 'network' };
    } finally {
      clearTimeout(timer);
    }
    if (day === dayKey()) return write(key, entry);
  }
  // Each endpoint has its own lock. A slow source cannot hold up a different column.
  function request(id, day) {
    const key = prefix + id + ':' + day;
    if (!requests.has(key)) {
      const task = async () => {
        if (navigator.locks) {
          try {
            return await navigator.locks.request(key, () => load(id, day));
          } catch {
            /* Some private browsing contexts disable the lock manager. */
          }
        }
        return load(id, day);
      };
      requests.set(
        key,
        task().finally(() => requests.delete(key))
      );
    }
    return requests.get(key);
  }
  // Only remove retired module entries in this site's own versioned namespace.
  function pruneRetiredModules() {
    try {
      for (let i = localStorage.length - 1; i >= 0; i--) {
        const key = localStorage.key(i);
        if (!key?.startsWith(prefix)) continue;
        const id = key.slice(prefix.length);
        if (/^[a-z]+$/.test(id) && !ids.includes(id)) remove(key);
      }
    } catch {
      /* Storage may be disabled. */
    }
  }

  function refresh(day, render) {
    pruneRetiredModules();
    // Sweep only our keys, and do so before scheduling any new network work.
    const pending = [];
    for (const id of ids) {
      const hit = getToday(id, day);
      if (hit && hit.error !== 'interrupted') render(id, hit);
      else pending.push(id);
    }
    for (const id of pending) {
      request(id, day).then((entry) => {
        if (entry && day === dayKey()) render(id, entry);
      });
    }
  }
  window.addEventListener('storage', (e) => {
    if (!e.key?.startsWith(prefix)) return;
    const id = e.key.slice(prefix.length);
    if (!ids.includes(id)) return;
    const entry = read(e.key);
    if (
      entry?.day === dayKey() &&
      (validItems(id, entry.items) || (failures.has(entry.error) && entry.error !== 'interrupted'))
    )
      window.dispatchEvent(new CustomEvent('daily:update', { detail: { id, entry } }));
  });
  return { dayKey, ids, refresh, pad };
})();
