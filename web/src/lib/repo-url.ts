export interface ParsedRepo {
  owner: string;
  name: string;
  fullName: string;
  htmlUrl: string;
}

const ownerPattern = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$/;
const namePattern = /^[A-Za-z0-9_.-]{1,100}$/;

export function parseRepoInput(raw: string): ParsedRepo | null {
  const input = raw.trim();
  if (!input) return null;

  let candidate = input;
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(candidate)) {
    if (/^github\.com\//i.test(candidate)) {
      candidate = `https://${candidate}`;
    } else if (/^[^/\s]+\/[^/\s]+$/.test(candidate)) {
      candidate = `https://github.com/${candidate}`;
    } else {
      return null;
    }
  }

  let url: URL;
  try {
    url = new URL(candidate);
  } catch {
    return null;
  }

  if (!["github.com", "www.github.com"].includes(url.hostname.toLowerCase())) return null;
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;

  const parts = url.pathname.split("/").filter(Boolean);
  if (parts.length !== 2) return null;

  const owner = parts[0];
  const name = parts[1].replace(/\.git$/i, "");
  if (!ownerPattern.test(owner) || !namePattern.test(name)) return null;
  if (name === "." || name === "..") return null;

  return {
    owner,
    name,
    fullName: `${owner}/${name}`,
    htmlUrl: `https://github.com/${owner}/${name}`,
  };
}
