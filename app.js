(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const data = {};
  // Let the worker cache images and lunar-javascript starting on the very first visit.
  const sw = (() => {
    try {
      return navigator.serviceWorker;
    } catch {
      return null;
    }
  })();
  const mediaReady = (async () => {
    if (!sw || !['http:', 'https:'].includes(location.protocol)) return;
    if (sw.controller) return;
    const ready = async () => {
      await sw.register('./sw.js');
      await sw.ready;
      if (!sw.controller)
        await new Promise((done) => sw.addEventListener('controllerchange', done, { once: true }));
    };
    await Promise.race([ready().catch(() => {}), new Promise((done) => setTimeout(done, 2200))]);
  })();
  const meta = {
    world: ['每天 60 秒读懂世界', 'globe'],
    hot: ['微博热搜', 'weibo'],
    bing: ['必应每日壁纸', 'picture'],
    rates: ['当日汇率', 'currency'],
    toutiao: ['头条热搜榜', 'toutiao'],
    zhihu: ['知乎话题榜', 'zhihu'],
    it: ['实时 IT 资讯', 'cpu'],
    history: ['历史上的今天', 'history'],
    hn: ['Hacker News 热帖', 'hn'],
    movies: ['豆瓣全球口碑电影榜', 'film'],
  };
  const filters = {
    all: Daily.ids,
    tech: ['it', 'hn'],
    charts: ['hot', 'toutiao', 'zhihu', 'hn', 'movies'],
    life: ['bing', 'rates', 'history'],
  };
  const ranking = new Set(['hot', 'toutiao', 'zhihu']);
  const paths = {
    toutiao: '<path d="M4 5h16v13a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8M7 9h5v4H7zM15.5 9H17m-1.5 4H17M7 16.5h10"/>',
    zhihu:
      '<path d="M5.5 3 3 8m2-2h6M8 6v5M3 11h9M8 11c-.2 4-1.9 7.3-5 9.5m5.2-6.2 3.2 4.3M14 5h7v13h-3l-2 2v-2h-2z"/>',
    hn: '<path stroke-width="2.7" d="M5.5 4 12 13 18.5 4M12 13v7"/>',
    vote: '<path fill="currentColor" stroke="none" d="m12 4 10 16H2Z"/>',
    discuss:
      '<path d="M21 11.5a8.9 8.9 0 0 1-9.1 8.6 10 10 0 0 1-3.8-.8L3 21l1.6-4.7A8.1 8.1 0 0 1 3 11.5a9 9 0 0 1 18 0Z"/>',
    search: '<circle cx="10.5" cy="10.5" r="7.2"/><path d="m16 16 5 5"/>',
    moon: '<path d="M20.8 14A9 9 0 0 1 10 3.1 9.1 9.1 0 1 0 20.8 14Z"/>',
    lunar: '<path d="M20.8 14A9 9 0 0 1 10 3.1 9.1 9.1 0 1 0 20.8 14ZM17 3v5m-2.5-2.5h5"/>',
    sun: '<circle cx="12" cy="12" r="4.6"/><path d="M12 1v2.5M12 20.5V23M1 12h2.5m17 0H23M4.2 4.2 6 6m12 12 1.8 1.8M4.2 19.8 6 18M18 6l1.8-1.8"/>',
    calendar:
      '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7.5 3v4M16.5 3v4M3 10h18m-13 4h2m4 0h2m-8 3.5h2"/>',
    close: '<path d="m6 6 12 12M18 6 6 18"/>',
    up: '<path d="m5 11 7-7 7 7m-7-7v16"/>',
    globe: '<circle cx="12" cy="12" r="9.3"/><ellipse cx="12" cy="12" rx="4.2" ry="9.3"/><path d="M3 12h18"/>',
    weibo:
      '<g stroke="none"><path fill="#e73439" d="M18.8 11.7c.5-1.7.2-2.8-.8-3.2-1.1-.5-3-.1-4.8.6.7-2.1.1-3.8-1.8-3.7C8 5.5 1 11.4 1 16c0 3.5 4.3 6.2 9.8 6.2 5.9 0 10.7-3.2 10.7-6.9 0-1.7-1.1-2.9-2.7-3.6Z"/><ellipse cx="10.8" cy="16.1" rx="7.6" ry="4.9" fill="white" transform="rotate(-9 10.8 16.1)"/><ellipse cx="10.5" cy="16" rx="3.9" ry="3.2" fill="#492e35" transform="rotate(-23 10 16)"/><circle cx="9" cy="16.6" r="1.25" fill="white"/><circle cx="11.9" cy="15" r=".56" fill="white"/></g><path stroke="#ff8e2f" stroke-width="1.9" d="M16.6 2a6 6 0 0 1 5.7 7.3m-5.7-4.1a2.9 2.9 0 0 1 2.6 2.3"/>',
    heat: '<path stroke="none" fill="currentColor" d="M12 22C2 22 1 11.3 7.7 6.9 7 10 9 10.3 9.6 9c1.4-2.8-.1-5.9 1.1-8 1.5 3.5 8.9 5.4 9.4 12.6.3 4.7-3.6 8.4-8.1 8.4Zm.1-2.3c2.8 0 4-2.2 3.3-4.1-.5-1.6-2.4-3.1-2.4-4.6-1.2 2.1-4 3.6-4 5.6 0 1.9 1.5 3.1 3.1 3.1Z"/>',
    picture:
      '<rect x="2.8" y="4" width="18.4" height="16" rx="3"/><circle cx="8" cy="9" r="1.4"/><path d="m4 19 5-5 2.5 2L16 11l5 5"/>',
    expand: '<path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5"/>',
    pin: '<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.7"/>',
    currency:
      '<circle cx="9" cy="9" r="6.6"/><path d="M11 6.5H8.6c-2.8 0-2.6 2.5 0 2.5h.8c2.5 0 2.5 2.6 0 2.6H7M9 5v1.4m0 5.4V13m9-4a6.7 6.7 0 1 1-9 9"/>',
    switch: '<path d="M3 8h17l-4-4m5 12H4l4 4"/>',
    cpu: '<rect x="5" y="5" width="14" height="14" rx="3"/><rect x="9" y="9" width="6" height="6" rx="1"/><path d="M9 2v3m6-3v3m-6 14v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3"/>',
    history: '<path d="M3 11a9 9 0 1 1 2.3 7.1M3 5v6h5m4-4v5l3.8 2.5"/>',
    film: '<rect x="2.5" y="3.5" width="19" height="17" rx="2"/><path d="M7 4v16M17 4v16M3 9h4m-4 6h4M17 9h4m-4 6h4M7 12h10"/>',
    star: '<path stroke="none" fill="currentColor" d="m12 1 3.5 7 7.6 1.1-5.5 5.4 1.3 7.6-6.9-3.6-6.9 3.6 1.3-7.6L.9 9.1 8.5 8Z"/>',
    prev: '<path d="m14.6 6-6 6 6 6"/>',
    next: '<path d="m9.4 6 6 6-6 6"/>',
    external: '<path d="M5 19 19 5M6 5h13v13"/>',
    cloud: '<path d="M5 5l15 15M4 9a5 5 0 0 0 2 9h8M9 5a7 7 0 0 1 10 5 4.2 4.2 0 0 1 2 7"/>',
  };
  function node(tag, classes = '', value) {
    const el = document.createElement(tag);
    if (classes) el.className = classes;
    if (value != null) el.textContent = value;
    return el;
  }
  function icon(id) {
    const el = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    for (const [name, value] of Object.entries({
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': 1.85,
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
      'aria-hidden': 'true',
    }))
      el.setAttribute(name, value);
    el.innerHTML = paths[id]; // Only fixed, local SVG definitions.
    return el;
  }
  document.querySelectorAll('[data-icon]').forEach((el) => el.append(icon(el.dataset.icon)));
  function label(el, name) {
    el.title = name;
    el.setAttribute('aria-label', name);
    return el;
  }
  function button(classes, name, action, symbol) {
    const el = label(node('button', classes), name);
    if (symbol) el.append(icon(symbol));
    el.addEventListener('click', action);
    return el;
  }
  function link(href, classes = '', value) {
    const el = node('a', classes, value);
    el.href = href;
    el.target = '_blank';
    el.rel = 'noopener noreferrer';
    return el;
  }
  function picture(item, lazy = true) {
    const img = node('img');
    img.alt = '';
    img.decoding = 'async';
    img.referrerPolicy = 'no-referrer';
    if (lazy) img.loading = 'lazy';
    img.onerror = () => {
      if (item.backup && img.src !== item.backup) {
        img.src = item.backup;
        return;
      }
      img.hidden = true;
      img.parentElement?.classList.add('missing');
    };
    mediaReady.then(() => {
      if (img.isConnected) img.src = item.cover;
    });
    return img;
  }
  const system = matchMedia('(prefers-color-scheme:dark)');
  function isDark() {
    return (document.documentElement.dataset.theme || (system.matches ? 'dark' : 'light')) === 'dark';
  }
  function themeIcon() {
    $('theme').replaceChildren(icon(isDark() ? 'sun' : 'moon'));
    label($('theme'), isDark() ? '切换到浅色模式' : '切换到深色模式');
    document.querySelector('meta[name="theme-color"]').content = isDark() ? '#0e191e' : '#f5f7f7';
  }
  $('theme').onclick = () => {
    const mode = isDark() ? 'light' : 'dark';
    document.documentElement.dataset.manual = 'true';
    document.documentElement.dataset.theme = mode;
    try {
      localStorage.setItem('zhaowen:theme', mode);
    } catch {}
    themeIcon();
  };
  system.addEventListener('change', () => {
    if (!document.documentElement.dataset.manual) {
      document.documentElement.dataset.theme = system.matches ? 'dark' : 'light';
      themeIcon();
    }
  });
  themeIcon();
  let currentDay = '',
    currentHour = -1;
  function showLunar() {
    if (!window.Solar) return false;
    try {
      const d = new Date();
      const l = Solar.fromYmd(d.getFullYear(), d.getMonth() + 1, d.getDate()).getLunar();
      $('lunar').textContent =
        '农历' + l.getYearInGanZhi() + '年' + l.getMonthInChinese() + '月' + l.getDayInChinese();
      return true;
    } catch {
      return false;
    }
  }
  let calendarLoading = false;
  function loadCalendar() {
    if (calendarLoading || showLunar()) return;
    calendarLoading = true;
    const sources = [
      'https://cdn.jsdelivr.net/npm/lunar-javascript@1.7.7/lunar.min.js',
      'https://unpkg.com/lunar-javascript@1.7.7/lunar.js',
    ];
    const attempt = () => {
      if (showLunar()) {
        calendarLoading = false;
        return;
      }
      if (!sources.length) {
        calendarLoading = false;
        $('lunar').textContent = '农历暂不可用';
        return;
      }
      const s = node('script');
      s.crossOrigin = 'anonymous';
      s.src = sources.shift();
      s.async = true;
      const timer = setTimeout(() => {
        s.onerror = null;
        s.remove();
        attempt();
      }, 9000);
      s.onload = s.onerror = () => {
        clearTimeout(timer);
        attempt();
      };
      document.head.append(s);
    };
    attempt();
  }
  function tick() {
    const d = new Date(),
      day = Daily.dayKey(d),
      hr = d.getHours();
    const t = [hr, d.getMinutes(), d.getSeconds()].map(Daily.pad).join(':');
    $('clock').textContent = t;
    $('clock').dateTime = t;
    if (currentHour !== hr) {
      currentHour = hr;
      $('greeting').textContent =
        hr < 5
          ? '夜深了'
          : hr < 9
            ? '早上好'
            : hr < 12
              ? '上午好'
              : hr < 14
                ? '中午好'
                : hr < 18
                  ? '下午好'
                  : '晚上好';
      $('sky').replaceChildren(icon(hr < 5 || hr >= 18 ? 'lunar' : 'sun'));
    }
    if (day === currentDay) return;
    currentDay = day;
    sw?.controller?.postMessage('sweep');
    $('date').dateTime = day;
    $('date').textContent =
      d.getFullYear() + '年' + (d.getMonth() + 1) + '月' + d.getDate() + '日星期' + '日一二三四五六'[d.getDay()];
    showLunar();
    if ($('reader').open) $('reader').close();
    movieOffset = 0;
    for (const id of Daily.ids) {
      delete data[id];
      render(id);
    }
    Daily.refresh(day, receive);
  }
  function ticker() {
    tick();
    setTimeout(ticker, 1005 - (Date.now() % 1000));
  }
  let view = 'all',
    movieOffset = 0,
    reverse = false;
  function navigate() {
    const name = location.hash.slice(1);
    if (name === 'top') return;
    view = Object.hasOwn(filters, name) ? name : 'all';
    document.querySelectorAll('nav a').forEach((el) => {
      if (el.hash === '#' + view) {
        el.setAttribute('aria-current', 'page');
        $('category').textContent = el.textContent;
        document.title = '朝闻 Daily · ' + el.textContent;
      } else el.removeAttribute('aria-current');
    });
    for (const id of Daily.ids) $(id).hidden = !filters[view].includes(id);
    $('feed').dataset.view = view;
    movieOffset = 0;
    previousCount = movieCount();
    for (const id of Daily.ids) if (data[id] && !$(id).hidden) render(id);
  }
  window.addEventListener('hashchange', navigate);
  document.querySelector('.back').onclick = (e) => {
    e.preventDefault();
    window.scrollTo({ top: 0 });
  };
  document.querySelector('.brand').onclick = () => window.scrollTo({ top: 0 });
  function receive(id, entry) {
    if (entry.day !== currentDay || data[id] === entry) return;
    data[id] = entry;
    render(id);
    if ($('reader').open && dialogID === 'search') results();
  }
  function heading(id) {
    const [title, symbol] = meta[id],
      h = node('h2');
    const badge = node('span', 'badge ' + id);
    badge.append(icon(symbol));
    h.append(badge, node('span', '', title));
    return h;
  }
  function more(id) {
    const btn = button('more', '查看全部' + meta[id][0], () => openList(id), 'next');
    btn.prepend('全部');
    btn.setAttribute('aria-haspopup', 'dialog');
    return btn;
  }
  function status(id) {
    const reason = data[id]?.error;
    const box = node('div', reason ? 'status' : 'bones');
    box.setAttribute('role', 'status');
    if (reason) {
      const message = {
        timeout: '请求超时',
        network: '暂时无法获取内容',
        empty: '暂无可读内容',
        offline: '当前处于离线状态',
        interrupted: '上次加载未完成',
      };
      box.append(
        icon('cloud'),
        node('strong', '', message[reason]),
        node('span', '', reason === 'offline' ? '联网后自动加载' : '明天将自动更新')
      );
    } else {
      box.setAttribute('aria-label', '内容加载中');
      for (let i = 0; i < 5; i++) box.append(node('i'));
    }
    return box;
  }
  function heat(s) {
    const n = Number(String(s).replace(/,/g, ''));
    if (!Number.isFinite(n)) return s;
    return n >= 1e8 ? (n / 1e8).toFixed(1) + '亿' : n >= 1e4 ? (n / 1e4).toFixed(1) + '万' : String(n);
  }
  function hackerPost(item, expanded = false) {
    const post = node(expanded ? 'article' : 'li', 'hn-post');
    const copy = node('div', 'hn-copy');
    const title = node('h3');
    if (item.url) title.append(link(item.url, 'hn-link', item.title));
    else title.textContent = item.title;
    const info = node('div', 'hn-info');
    if (item.points !== null) {
      const points = node('span', 'hn-points', item.points + ' 分');
      points.prepend(icon('vote'));
      info.append(points);
    }
    if (item.author) info.append(node('span', 'hn-author', item.author));
    if (item.discussion || item.comments !== null) {
      const text = item.comments === null ? '查看评论' : item.comments + ' 条评论';
      const comments = item.discussion
        ? link(item.discussion, 'hn-discussion', text)
        : node('span', 'hn-discussion', text);
      if (item.discussion) comments.setAttribute('aria-label', text + ' · ' + item.title);
      comments.prepend(icon('discuss'));
      info.append(comments);
    }
    copy.append(title);
    if (info.childElementCount) copy.append(info);
    post.append(node('span', 'num', Daily.pad(item.rank)), copy);
    return post;
  }

  // Zhihu may supply formatted heat text. Keep its unit and avoid duplicating the label.
  function trendInfo(item) {
    const info = node('span', 'trend-info');
    if (item.heat) {
      const value = heat(item.heat);
      const h = node('span', 'heat', /热度/.test(value) ? value : value + ' 热度');
      h.prepend(icon('heat'));
      info.append(h);
    }
    if (item.answers != null) info.append(node('span', 'answers', item.answers + ' 个回答'));
    return info;
  }

  function story(id, item, index) {
    const li = node('li');
    const el = item.url ? link(item.url, 'story') : button('story', item.title, () => openList(id, index));
    if (!item.url) el.setAttribute('aria-haspopup', 'dialog');
    el.title = item.title;
    if (id === 'world') el.append(node('span', 'num', Daily.pad(index + 1)));
    const rank = item.rank || index + 1;
    if (ranking.has(id)) el.append(node('span', 'rank', rank));
    if (id === 'history') el.append(node('span', 'year', item.year ? item.year + '年' : '往昔'));
    if (id === 'it') el.append(node('span', 'tiny'));
    const copy = node('span', 'copy');
    copy.append(node('span', 'headline', item.title));
    if (id === 'zhihu' && (item.heat || item.answers != null)) copy.append(trendInfo(item));
    el.append(copy);
    if ((id === 'hot' || id === 'toutiao') && item.heat) {
      el.setAttribute('aria-label', '第 ' + rank + ' 名，' + item.title + '，热度 ' + item.heat);
      const h = node('span', 'heat', heat(item.heat));
      h.prepend(icon('heat'));
      h.title = '热度 ' + item.heat;
      el.append(h);
    }
    li.append(el);
    return li;
  }
  function wall(item) {
    const el = button('wall', '查看壁纸和说明 · ' + item.title, () => openList('bing'));
    el.setAttribute('aria-haspopup', 'dialog');
    const head = node('span', 'wall-heading', meta.bing[0]);
    head.prepend(icon('picture'));
    const enlarge = node('span', 'enlarge');
    enlarge.append(icon('expand'));
    const caption = node('span', 'caption');
    caption.append(icon('pin'), node('span', '', item.title));
    el.append(picture(item, false), head, enlarge, caption);
    return el;
  }
  const order = ['USD', 'EUR', 'JPY', 'GBP', 'HKD', 'AUD', 'SGD', 'CAD', 'KRW', 'CHF'];
  const names = {
    USD: '美元',
    EUR: '欧元',
    JPY: '日元',
    GBP: '英镑',
    HKD: '港元',
    CNY: '人民币',
    AUD: '澳元',
    SGD: '新加坡元',
    CAD: '加元',
    KRW: '韩元',
    CHF: '瑞士法郎',
    FOK: '法罗群岛克朗',
    GGP: '根西岛镑',
    IMP: '马恩岛镑',
    JEP: '泽西岛镑',
    KID: '基里巴斯元',
    TVD: '图瓦卢元',
    SHP: '圣赫勒拿镑',
    CLF: '智利发展单位',
    CNH: '离岸人民币',
    XCG: '加勒比盾',
    XAF: '中非法郎',
    XOF: '西非法郎',
    XCD: '东加勒比元',
    XPF: '太平洋法郎',
    XDR: '特别提款权',
    ZWG: '津巴布韦金元',
  };
  let currencyNames;
  try {
    currencyNames = new Intl.DisplayNames('zh-CN', { type: 'currency' });
  } catch {}
  const nameOf = (code) => names[code] || currencyNames?.of(code) || code;
  const regionsOf = (code) => (typeof CurrencyFlags === 'undefined' ? [] : CurrencyFlags.forCurrency(code));
  function regionFlag(region) {
    const img = node('img', 'flag');
    img.alt = region.name;
    img.title = region.name;
    img.dataset.region = region.region;
    img.width = img.height = 24;
    img.src = region.src;
    return img;
  }
  function rateFlag(regions, code) {
    if (regions.length === 1) return regionFlag(regions[0]);
    if (!regions.length) {
      const globe = node('span', 'flag global-unit');
      globe.setAttribute('role', 'img');
      label(globe, code === 'XDR' ? '国际货币基金组织特别提款权' : '国际计价单位');
      globe.append(icon('globe'));
      return globe;
    }
    const stack = node('span', 'region-stack');
    stack.setAttribute('role', 'img');
    label(stack, regions.map((r) => r.name).join('、'));
    for (const r of regions.slice(0, 2)) stack.append(regionFlag(r));
    return stack;
  }
  function sharedRate(row, regions) {
    const box = node('details', 'shared-rate');
    const list = node('ul', 'member-flags');
    for (const region of regions) {
      const li = node('li');
      const flag = regionFlag(region);
      flag.alt = '';
      li.append(flag, node('span', '', region.name));
      list.append(li);
    }
    const indicator = node('span', 'members-toggle');
    indicator.append(icon('next'));
    row.querySelector('.ticker').append(indicator);
    box.append(row, list);
    return box;
  }
  function rateList(items, full = false, q = '') {
    const section = node('div', 'currencies');
    const base = items.find((x) => x.title === 'CNY') || items.find((x) => x.rate === 1) || items[0];
    const list = items
      .filter((x) => x !== base)
      .sort((a, b) => {
        const pos = (code) => (order.includes(code) ? order.indexOf(code) : 99);
        return pos(a.title) - pos(b.title);
      });
    const basis = base.title;
    const codeText = names[basis] || basis;
    const selector = button(
      'swap',
      reverse ? '显示外币兑' + codeText : '显示' + codeText + '兑外币',
      () => {
        reverse = !reverse;
        render('rates');
        if ($('reader').open) {
          if (dialogID === 'rates') fillList('rates');
          else results();
          $('reader').querySelector('.swap')?.focus({ preventScroll: true });
        } else $('rates').querySelector('.swap')?.focus({ preventScroll: true });
      },
      'switch'
    );
    selector.prepend(rateFlag(regionsOf(basis), basis), reverse ? '1 ' + basis + ' 可兑' : '兑' + codeText);
    if (!full) $('rates').querySelector('.card-head').append(selector);
    else section.append(selector);
    for (const v of full ? list : list.slice(0, 5)) {
      const code = v.title;
      const regions = regionsOf(code);
      if (
        q &&
        ![code, nameOf(code), basis, nameOf(basis), ...regions.map((r) => r.name)].some((term) =>
          term.toLowerCase().includes(q)
        )
      )
        continue;
      const amount = reverse ? v.rate / base.rate : base.rate / v.rate;
      const expandable = full && regions.length > 1;
      const row = node(expandable ? 'summary' : 'div', 'rate-row');
      row.dataset.currency = code;
      const flag = rateFlag(regions, code);
      const value = amount < 0.0001 ? amount.toPrecision(4) : amount.toFixed(4);
      row.append(
        flag,
        node('span', 'currency-name', nameOf(code)),
        node('span', 'ticker', code),
        node('b', 'amount', value)
      );
      row.title = reverse ? '1 ' + basis + ' = ' + value + ' ' + code : '1 ' + code + ' = ' + value + ' ' + basis;
      if (expandable) {
        row.title += ' · 展开查看使用该货币的国家和地区';
        const group = sharedRate(row, regions);
        group.open = Boolean(q && regions.some((r) => r.name.toLowerCase().includes(q)));
        section.append(group);
      } else {
        section.append(row);
      }
    }
    return section;
  }
  function poster(item) {
    const frame = node('span', 'poster');
    frame.append(icon('film'));
    frame.append(node('span', 'print-title', item.title));
    if (item.cover) frame.append(picture(item));
    else frame.classList.add('missing');
    frame.append(node('span', 'movie-no', item.rank));
    return frame;
  }
  function score(item) {
    const el = node('span', 'score', item.rating || '暂无评分');
    if (item.rating) el.prepend(icon('star'));
    return el;
  }
  const movieCount = () => (innerWidth > 1000 ? 5 : innerWidth > 720 ? 4 : innerWidth > 540 ? 3 : 2);
  function movies(items, header) {
    const count = movieCount();
    const set = node('div', 'movies');
    const controls = node('div', 'movie-buttons');
    const pages = Math.ceil(items.length / count);
    const turn = (n) => {
      movieOffset = ((Math.floor(movieOffset / count) + n + pages) % pages) * count;
      render('movies');
      $('movies')
        .querySelector(n > 0 ? '.next' : '.prev')
        ?.focus({ preventScroll: true });
    };
    if (pages > 1)
      controls.append(
        button('prev', '上一组电影', () => turn(-1), 'prev'),
        node('span', '', Math.floor(movieOffset / count) + 1 + ' / ' + pages),
        button('next', '下一组电影', () => turn(1), 'next')
      );
    controls.append(more('movies'));
    header.append(controls);
    set.style.setProperty('--count', count);
    set.setAttribute('aria-live', 'polite');
    items.slice(movieOffset, movieOffset + count).forEach((item, i) => {
      const movie = button(
        'movie',
        '第 ' + item.rank + ' 名，' + item.title + (item.rating ? '，评分 ' + item.rating : '，暂无评分'),
        () => openList('movies', movieOffset + i)
      );
      movie.append(poster(item), node('span', 'movie-name', item.title), score(item));
      set.append(movie);
    });
    return set;
  }
  let previousCount = movieCount();
  window.addEventListener('resize', () => {
    if (previousCount === movieCount()) return;
    previousCount = movieCount();
    movieOffset = 0;
    if (data.movies) render('movies');
  });
  function render(id) {
    const card = $(id),
      items = data[id]?.items;
    const header = node('div', 'card-head');
    header.append(heading(id));
    card.setAttribute('aria-label', meta[id][0]);
    card.setAttribute('aria-busy', String(!data[id]));
    card.replaceChildren(header);
    card.classList.toggle('ready', Boolean(items));
    if (!items) {
      card.append(status(id));
      return;
    }
    if (id === 'bing') {
      card.replaceChildren(wall(items[0]));
      return;
    }
    if (id === 'rates') {
      const all = button('rates-title', '查看全部汇率', () => openList(id));
      const title = header.querySelector('h2');
      all.append(...title.childNodes, icon('next'));
      title.append(all);
      card.append(rateList(items));
      return;
    }
    if (id === 'movies') {
      card.append(movies(items, header));
      return;
    }
    header.append(more(id));
    if (id === 'hn') {
      const posts = node('ol', 'hn-posts');
      const visible = view === 'all' ? items.slice(0, 6) : items;
      visible.forEach((item) => posts.append(hackerPost(item)));
      card.append(posts);
      return;
    }
    const list = node('ol', 'stories');
    const limit = {
      world: 7,
      hot: 10,
      toutiao: 10,
      zhihu: 5,
      it: view === 'tech' ? 12 : 5,
      history: view === 'life' ? 9 : 6,
    };
    items.slice(0, limit[id]).forEach((v, i) => list.append(story(id, v, i)));
    card.append(list);
  }

  const dialog = $('reader'),
    body = $('read-body');
  let dialogID = '';
  function openDialog(id) {
    dialogID = id;
    dialog.dataset.section = id;
    $('reader-title').replaceChildren();
    if (id === 'search') $('reader-title').textContent = '搜索资讯';
    else $('reader-title').append(...heading(id).childNodes);
    $('query-box').hidden = id !== 'search';
    body.replaceChildren();
    dialog.showModal();
    body.scrollTop = 0;
  }
  function article(id, item, index) {
    if (id === 'hn') return hackerPost(item, true);
    const el = node('article', 'article ' + id);
    const content = node('div', 'content');
    if (id === 'movies') el.append(poster(item));
    else if (id === 'history' && item.year) el.append(node('span', 'year', item.year + '年'));
    else if (id !== 'bing')
      el.append(node('span', 'num', Daily.pad(ranking.has(id) ? item.rank || index + 1 : index + 1)));
    const title = node('h3');
    if (ranking.has(id) && item.url) title.append(link(item.url, 'topic-link', item.title));
    else title.textContent = item.title;
    if (id === 'movies') title.append(score(item));
    content.append(title);
    if (ranking.has(id) && (item.heat || item.answers != null)) content.append(trendInfo(item));
    if (id === 'bing') {
      const photo = node('div', 'wide-photo');
      photo.append(picture(item, false));
      content.prepend(photo);
    }
    for (const key of ['subtitle', 'detail', 'credit']) if (item[key]) content.append(node('p', key, item[key]));

    if (item.url) {
      const a = link(
        item.url,
        'out',
        id === 'bing'
          ? '查看原图'
          : id === 'movies'
            ? '前往豆瓣'
            : id === 'zhihu'
              ? '查看回答'
              : ranking.has(id)
                ? '查看话题'
                : '阅读原文'
      );
      a.append(icon('external'));
      content.append(a);
    }
    el.append(content);
    if ((id === 'toutiao' || id === 'zhihu') && item.cover) {
      const image = picture(item);
      image.className = 'topic-cover';
      el.append(image);
    }
    return el;
  }
  function fillList(id) {
    if (id === 'rates') {
      body.replaceChildren(rateList(data[id].items, true));
      return;
    }
    const fragment = new DocumentFragment();
    data[id].items.forEach((item, i) => fragment.append(article(id, item, i)));
    body.replaceChildren(fragment);
  }
  function openList(id, index) {
    if (!data[id]?.items) return;
    openDialog(id);
    fillList(id);
    if (index != null) {
      const focus = body.children[index];
      focus.classList.add('focused');
      focus.tabIndex = -1;
      focus.focus({ preventScroll: true });
      body.scrollTop = focus.offsetTop - body.children[0].offsetTop;
    }
  }
  function results() {
    const q = $('query').value.trim().toLowerCase();
    const frag = new DocumentFragment();
    if (!q) {
      frag.append(node('p', 'note', '在当天已加载的栏目中搜索，或选择栏目阅读全文。'));
      const choices = node('div', 'choices');
      for (const id of Daily.ids) {
        const b = button('choice', meta[id][0], () => openList(id));
        b.disabled = !data[id]?.items;
        b.append(...heading(id).childNodes);
        choices.append(b);
      }
      frag.append(choices);
    } else {
      for (const id of Daily.ids) {
        const rows = data[id]?.items;
        if (!rows) continue;
        const group = node('section', 'matches');
        if (id === 'rates') {
          const rates = rateList(rows, true, q);
          if (rates.childElementCount > 1) group.append(rates);
        } else
          rows.forEach((v, i) => {
            if (
              [v.title, v.detail, v.year, v.subtitle, v.author, meta[id][0]].some((s) =>
                s?.toLowerCase().includes(q)
              )
            )
              group.append(article(id, v, i));
          });
        if (group.childElementCount) {
          group.prepend(node('h3', 'match-title', meta[id][0]));
          frag.append(group);
        }
      }
      if (!frag.childElementCount) frag.append(node('p', 'note', '没有匹配的内容，试试更短的关键词。'));
    }
    body.replaceChildren(frag);
    body.scrollTop = 0;
  }
  function search() {
    $('query').value = '';
    openDialog('search');
    $('query').focus();
    results();
  }
  $('search').onclick = search;
  $('query').oninput = results;
  $('query').addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !event.isComposing) {
      event.preventDefault();
      dialog.close();
    }
  });
  $('close').onclick = () => dialog.close();
  dialog.addEventListener('close', () => {
    if (dialog.open) return; // A second dialog may have opened before this queued event.
    body.replaceChildren();
    dialogID = '';
  });
  dialog.addEventListener('click', (e) => {
    if (e.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
  });
  document.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      search();
    }
  });
  if (!/Mac|iPhone|iPad/.test(navigator.platform)) document.querySelector('kbd').textContent = 'Ctrl K';
  window.addEventListener('daily:volatile', () => {
    $('notice').hidden = false;
    $('notice').textContent = '浏览器没有可用的本地存储空间，部分数据只能保留到本页关闭。';
  });
  window.addEventListener('daily:update', (e) => receive(e.detail.id, e.detail.entry));
  window.addEventListener('online', () => {
    tick();
    Daily.refresh(currentDay, receive);
    if (!window.Solar) loadCalendar();
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) tick();
  });
  window.addEventListener('pageshow', tick);
  navigate();
  ticker();
  mediaReady.then(loadCalendar);
})();
