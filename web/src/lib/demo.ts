import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import type { DemoProbe } from "./types";

const demoWords =
  /demo|live\s*(site|demo|app)?|preview|playground|website|homepage|try\s+it|在线|演示|体验|预览|试用|访问|主页|官网/i;
const demoHosts = [
  "vercel.app",
  "netlify.app",
  "pages.dev",
  "github.io",
  "onrender.com",
  "render.com",
  "railway.app",
  "fly.dev",
  "streamlit.app",
  "gradio.live",
  "huggingface.co",
  "glitch.me",
  "replit.app",
  "replit.dev",
  "web.app",
  "firebaseapp.com",
  "surge.sh",
  "deno.dev",
];
const skipHosts = [
  "github.com",
  "www.github.com",
  "gist.github.com",
  "raw.githubusercontent.com",
  "user-images.githubusercontent.com",
  "shields.io",
  "img.shields.io",
  "badgen.net",
  "codecov.io",
  "coveralls.io",
  "linkedin.com",
  "www.linkedin.com",
  "twitter.com",
  "x.com",
  "discord.gg",
  "discord.com",
  "npmjs.com",
  "pypi.org",
  "crates.io",
  "pkg.go.dev",
  "doi.org",
  "choosealicense.com",
  "opensource.org",
];

interface DemoCandidate {
  url: string;
  source: "homepage" | "readme";
}

export function isPublicAddress(address: string): boolean {
  const normalized = address.toLowerCase();
  if (normalized.includes("%")) return false;
  const version = isIP(normalized);
  if (version === 4) {
    const parts = normalized.split(".").map(Number);
    const [a, b, c] = parts;
    if (parts.length !== 4 || parts.some((part) => !Number.isInteger(part) || part < 0 || part > 255)) {
      return false;
    }
    if (a === 0 || a === 10 || a === 127 || a >= 224) return false;
    if (a === 100 && b >= 64 && b <= 127) return false;
    if (a === 169 && b === 254) return false;
    if (a === 172 && b >= 16 && b <= 31) return false;
    if (a === 192 && b === 168) return false;
    if (a === 192 && b === 0 && (c === 0 || c === 2)) return false;
    if (a === 192 && b === 88 && c === 99) return false;
    if (a === 198 && (b === 18 || b === 19)) return false;
    if (a === 198 && b === 51 && c === 100) return false;
    if (a === 203 && b === 0 && c === 113) return false;
    return true;
  }
  if (version === 6) {
    if (normalized === "::" || normalized === "::1") return false;
    if (normalized.startsWith("::ffff:") || normalized.startsWith("::ffff:0:")) return false;
    if (normalized.startsWith("fe8") || normalized.startsWith("fe9")) return false;
    if (normalized.startsWith("fea") || normalized.startsWith("feb")) return false;
    if (normalized.startsWith("fec") || normalized.startsWith("fed") || normalized.startsWith("fee") || normalized.startsWith("fef")) {
      return false;
    }
    if (normalized.startsWith("fc") || normalized.startsWith("fd")) return false;
    if (normalized.startsWith("ff")) return false;
    if (normalized.startsWith("2001:db8:")) return false;
    if (normalized.startsWith("64:ff9b:")) return false;
    return true;
  }
  return false;
}

function normalizeHttpsCandidate(value: string): URL | null {
  const trimmed = value.trim().replace(/[),.;!?]+$/g, "");
  if (!/^https?:\/\//i.test(trimmed)) return null;
  try {
    const url = new URL(trimmed);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    if (!url.hostname || url.username || url.password) return null;
    return url;
  } catch {
    return null;
  }
}

function isDemoHost(host: string): boolean {
  return demoHosts.some((suffix) => host === suffix || host.endsWith(`.${suffix}`));
}

function isDemoCandidate(url: URL, label: string): boolean {
  const host = url.hostname.toLowerCase();
  if (skipHosts.some((item) => host === item || host.endsWith(`.${item}`))) return false;
  return demoWords.test(label) || demoWords.test(`${url.pathname}${url.search}`) || isDemoHost(host);
}

function readmeCandidates(markdown: string): DemoCandidate[] {
  const found: Array<{ url: URL; label: string; index: number }> = [];
  const markdownLinks = /\[([^\]\n]{1,120})\]\(\s*<?(https?:\/\/[^)\s>]+)>?(?:\s+"[^"]*")?\s*\)/g;
  for (const match of markdown.matchAll(markdownLinks)) {
    const url = normalizeHttpsCandidate(match[2]);
    if (url) found.push({ url, label: match[1], index: match.index ?? 0 });
  }
  const htmlLinks = /<a\s[^>]*href=["'](https?:\/\/[^"']+)["'][^>]*>([\s\S]{0,160}?)<\/a>/gi;
  for (const match of markdown.matchAll(htmlLinks)) {
    const url = normalizeHttpsCandidate(match[1]);
    const label = match[2].replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
    if (url) found.push({ url, label, index: match.index ?? 0 });
  }
  found.sort((a, b) => a.index - b.index);
  const seen = new Set<string>();
  const candidates: DemoCandidate[] = [];
  for (const entry of found) {
    const url = entry.url.toString();
    if (seen.has(url)) continue;
    if (!isDemoCandidate(entry.url, entry.label)) continue;
    seen.add(url);
    candidates.push({ url, source: "readme" });
  }
  return candidates;
}

export function extractDemoCandidate(
  homepage: string | null,
  readmeText: string | null,
  repoHtmlUrl: string,
): DemoCandidate | null {
  if (homepage) {
    const url = normalizeHttpsCandidate(homepage);
    const host = url?.hostname.toLowerCase() ?? "";
    const skip = skipHosts.some((item) => host === item || host.endsWith(`.${item}`));
    if (url && !skip && !url.href.startsWith(repoHtmlUrl)) {
      return { url: url.toString(), source: "homepage" };
    }
  }
  if (readmeText) {
    const candidates = readmeCandidates(readmeText);
    if (candidates.length > 0) return candidates[0];
  }
  return null;
}

async function resolvesToPublicAddress(hostname: string): Promise<"public" | "private" | "missing"> {
  const lower = hostname.toLowerCase();
  if (lower === "localhost" || lower.endsWith(".localhost") || lower.endsWith(".local") || lower.endsWith(".internal")) {
    return "private";
  }
  if (isIP(lower)) {
    return isPublicAddress(lower) ? "public" : "private";
  }
  try {
    const addresses = await lookup(lower, { all: true, verbatim: true });
    if (addresses.length === 0) return "missing";
    return addresses.every((entry) => isPublicAddress(entry.address)) ? "public" : "private";
  } catch {
    return "missing";
  }
}

export async function probeDemoUrl(candidate: DemoCandidate): Promise<DemoProbe> {
  let current: URL;
  try {
    current = new URL(candidate.url);
  } catch {
    return {
      url: candidate.url,
      source: candidate.source,
      status: "unreachable",
      httpStatus: null,
      finalUrl: null,
      note: "Demo 地址格式无效。",
    };
  }

  for (let hop = 0; hop < 4; hop += 1) {
    if (current.protocol !== "https:" && current.protocol !== "http:") {
      return {
        url: candidate.url,
        source: candidate.source,
        status: "blocked",
        httpStatus: null,
        finalUrl: current.toString(),
        note: "只支持 HTTP 或 HTTPS 链接。",
      };
    }
    const resolved = await resolvesToPublicAddress(current.hostname);
    if (resolved === "private") {
      return {
        url: candidate.url,
        source: candidate.source,
        status: "blocked",
        httpStatus: null,
        finalUrl: null,
        note: "目标地址不是公网地址，未进行访问。",
      };
    }
    if (resolved === "missing") {
      return {
        url: candidate.url,
        source: candidate.source,
        status: "unreachable",
        httpStatus: null,
        finalUrl: null,
        note: "域名没有解析到可用地址。",
      };
    }

    let response: Response;
    try {
      response = await fetch(current, {
        method: "GET",
        redirect: "manual",
        headers: {
          "User-Agent": "project-evidence-check",
          Accept: "text/html,application/xhtml+xml,*/*;q=0.8",
          Range: "bytes=0-2048",
        },
        signal: AbortSignal.timeout(6_000),
      });
    } catch (error) {
      const timedOut =
        error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError");
      return {
        url: candidate.url,
        source: candidate.source,
        status: timedOut ? "timeout" : "error",
        httpStatus: null,
        finalUrl: current.toString(),
        note: timedOut ? "站点响应超时。" : "连接站点失败。",
      };
    }

    await response.body?.cancel().catch(() => undefined);

    if ([301, 302, 303, 307, 308].includes(response.status)) {
      const location = response.headers.get("location");
      if (!location) {
        return {
          url: candidate.url,
          source: candidate.source,
          status: "unreachable",
          httpStatus: response.status,
          finalUrl: current.toString(),
          note: "站点返回了没有目标地址的跳转。",
        };
      }
      try {
        current = new URL(location, current);
      } catch {
        return {
          url: candidate.url,
          source: candidate.source,
          status: "unreachable",
          httpStatus: response.status,
          finalUrl: current.toString(),
          note: "站点跳转到了无效地址。",
        };
      }
      continue;
    }

    const httpStatus = response.status;
    if (httpStatus >= 200 && httpStatus < 400) {
      return {
        url: candidate.url,
        source: candidate.source,
        status: "ok",
        httpStatus,
        finalUrl: current.toString(),
        note: null,
      };
    }
    if ([401, 403, 405, 406, 429, 451].includes(httpStatus)) {
      return {
        url: candidate.url,
        source: candidate.source,
        status: "blocked",
        httpStatus,
        finalUrl: current.toString(),
        note: "站点拒绝了自动访问检查，可能是登录限制或反爬策略。",
      };
    }
    if (httpStatus >= 500) {
      return {
        url: candidate.url,
        source: candidate.source,
        status: "error",
        httpStatus,
        finalUrl: current.toString(),
        note: "站点返回了服务器错误。",
      };
    }
    return {
      url: candidate.url,
      source: candidate.source,
      status: "unreachable",
      httpStatus,
      finalUrl: current.toString(),
      note: "站点返回了不可访问的状态。",
    };
  }

  return {
    url: candidate.url,
    source: candidate.source,
    status: "error",
    httpStatus: null,
    finalUrl: current.toString(),
    note: "站点跳转次数过多。",
  };
}
