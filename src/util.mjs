// Shared helpers: polite fetch, robots.txt, finding factory.
import { scopedFetch } from './headers.mjs';
// Strip trailing slashes without a regex (avoids quadratic backtracking on long slash runs).
const trimSlashesEnd = (s) => { let e = s.length; while (e > 0 && s.charCodeAt(e - 1) === 47) e--; return s.slice(0, e); };
export const UA_TOKEN = 'AISiteQA-Prototype/0.1';
export const UA = `Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36 ${UA_TOKEN}`;

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function politeFetch(url, opts = {}) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), opts.timeout ?? 15000);
  try {
    // opts.scope: custom headers for the target origin only (see headers.mjs)
    const res = await scopedFetch(url, {
      method: opts.method ?? 'GET',
      redirect: opts.redirect ?? 'follow',
      headers: { 'user-agent': UA, accept: opts.accept ?? '*/*' },
      signal: ctrl.signal,
    }, opts.scope);
    const body = opts.method === 'HEAD' ? '' : await res.text().catch(() => '');
    return { ok: res.ok, status: res.status, url: res.url, headers: Object.fromEntries(res.headers), body };
  } catch (e) {
    return { ok: false, status: 0, error: String(e.message || e), url, headers: {}, body: '' };
  } finally {
    clearTimeout(t);
  }
}

// Minimal robots.txt parser: groups for "*" and our token, longest-match Allow/Disallow.
export function parseRobots(text) {
  const groups = [];
  let cur = null;
  let lastWasAgent = false;
  for (const raw of (text || '').split(/\r?\n/)) {
    const line = raw.replace(/#.*/, '').trim();
    if (!line) continue;
    const ci = line.indexOf(':');
    if (ci < 1) continue;
    const kk = line.slice(0, ci).trim();
    if (!/^[a-z-]+$/i.test(kk)) continue;
    const key = kk.toLowerCase();
    const val = line.slice(ci + 1).trim();
    if (key === 'user-agent') {
      if (!lastWasAgent) { cur = { agents: [], rules: [], crawlDelay: null }; groups.push(cur); }
      cur.agents.push(val.toLowerCase());
      lastWasAgent = true;
    } else {
      lastWasAgent = false;
      if (!cur) continue;
      if (key === 'allow' || key === 'disallow') cur.rules.push({ allow: key === 'allow', path: val });
      if (key === 'crawl-delay') cur.crawlDelay = parseFloat(val) || null;
    }
  }
  const token = UA_TOKEN.split('/')[0].toLowerCase();
  const mine = groups.filter((g) => g.agents.some((a) => a !== '*' && token.includes(a)));
  const chosen = mine.length ? mine : groups.filter((g) => g.agents.includes('*'));
  const rules = chosen.flatMap((g) => g.rules);
  const crawlDelay = chosen.map((g) => g.crawlDelay).find((x) => x) ?? null;
  const sitemaps = [...(text || '').matchAll(/^\s*sitemap\s*:\s*(\S+)/gim)].map((x) => x[1]);
  return {
    crawlDelay,
    sitemaps,
    disallowsAll: rules.some((r) => !r.allow && r.path === '/') && !rules.some((r) => r.allow && r.path === '/'),
    allowed(pathname) {
      let best = null;
      for (const r of rules) {
        if (!r.path) continue; // "Disallow:" empty = allow all
        const pat = r.path.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*');
        const re = new RegExp('^' + (pat.endsWith('\\$') ? pat.slice(0, -2) + '$' : pat));
        if (re.test(pathname) && (!best || r.path.length > best.path.length || (r.path.length === best.path.length && r.allow))) best = r;
      }
      return !best || best.allow;
    },
  };
}

export const SEV_ORDER = { critical: 0, high: 1, medium: 2, low: 3, info: 4 };

export function makeCollector() {
  const findings = [];
  const seen = new Set();
  return {
    findings,
    add(f) {
      const key = f.dedupe ?? `${f.id}|${f.page ?? ''}|${f.title}`;
      if (seen.has(key)) {
        const ex = findings.find((x) => x._key === key);
        if (ex && f.page && !ex.pages.includes(f.page)) ex.pages.push(f.page);
        return;
      }
      seen.add(key);
      findings.push({ ...f, _key: key, pages: f.page ? [f.page] : [] });
    },
  };
}

export const host = (u) => { try { return new URL(u).host; } catch { return ''; } };
export const sameSite = (a, b) => host(a).replace(/^www\./, '') === host(b).replace(/^www\./, '');
export const normPath = (u) => { try { const x = new URL(u); return x.origin + (trimSlashesEnd(x.pathname) || '/'); } catch { return u; } };
export const trunc = (s, n = 140) => (s && s.length > n ? s.slice(0, n - 1) + '…' : s);

// Linear-time HTML to visible text: drops comments, script/style/noscript blocks and all tags by scanning, no backtracking regexes.
const RAW_BLOCKS = ['script', 'style', 'noscript'];
const isNameChar = (c) => /[a-z0-9_-]/i.test(c || '');
function findCommentClose(html, lt) {
  const from = lt + 4;
  if (html[from] === '>') return from + 1;
  if (html[from] === '-' && html[from + 1] === '>') return from + 2;
  let j = html.indexOf('--', from);
  while (j !== -1) {
    if (html[j + 2] === '>') return j + 3;
    if (html[j + 2] === '!' && html[j + 3] === '>') return j + 4;
    j = html.indexOf('--', j + 1);
  }
  return -1;
}
function rawBlockAt(html, i) {
  for (const name of RAW_BLOCKS) {
    if (html.slice(i + 1, i + 1 + name.length).toLowerCase() === name && !isNameChar(html[i + 1 + name.length])) return name;
  }
  return null;
}
function findRawClose(html, from, name) {
  let j = html.indexOf('</', from);
  while (j !== -1) {
    if (html.slice(j + 2, j + 2 + name.length).toLowerCase() === name && !isNameChar(html[j + 2 + name.length])) {
      const gt = html.indexOf('>', j + 2 + name.length);
      return gt === -1 ? -1 : gt + 1;
    }
    j = html.indexOf('</', j + 2);
  }
  return -1;
}
export function htmlToText(html) {
  html = String(html || '');
  const out = [];
  const noClose = new Set();
  let i = 0;
  const n = html.length;
  while (i < n) {
    const lt = html.indexOf('<', i);
    if (lt === -1) { out.push(html.slice(i)); break; }
    if (lt > i) out.push(html.slice(i, lt));
    if (html.startsWith('<!--', lt)) {
      const end = findCommentClose(html, lt);
      if (end === -1) break;
      out.push(' ');
      i = end;
      continue;
    }
    const gt = html.indexOf('>', lt + 1);
    if (gt === -1) { out.push(html.slice(lt)); break; }
    if (gt === lt + 1) { out.push('<>'); i = gt + 1; continue; }
    const raw = rawBlockAt(html, lt);
    if (raw && !noClose.has(raw)) {
      const end = findRawClose(html, gt + 1, raw);
      if (end !== -1) { out.push(' '); i = end; continue; }
      noClose.add(raw);
    }
    out.push(' ');
    i = gt + 1;
  }
  return out.join('').replace(/&[a-z#0-9]+;/gi, ' ').replace(/\s+/g, ' ').trim();
}
