"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRightIcon } from "@/components/icons";

interface ExampleRepo {
  label: string;
  url: string;
}

interface ScanFormProps {
  examples?: ExampleRepo[];
}

export function ScanForm({ examples = [] }: ScanFormProps) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [url, setUrl] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    if (!url.trim()) {
      setError("先贴一个公开 GitHub 仓库地址。");
      inputRef.current?.focus();
      return;
    }
    setPending(true);
    setError(null);
    try {
      const response = await fetch("/api/scans", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      });
      const data = (await response.json().catch(() => null)) as
        | { id?: string; error?: { message?: string } }
        | null;
      if (!response.ok || !data?.id) {
        setError(data?.error?.message ?? "体检没有完成，请稍后再试。");
        return;
      }
      setPending(false);
      router.push(`/reports/${data.id}`);
    } catch {
      setError("请求没有发出去，请检查网络后重试。");
      setPending(false);
    }
  }

  function chooseExample(example: ExampleRepo) {
    setUrl(example.url);
    setError(null);
    inputRef.current?.focus();
  }

  return (
    <div id="scan" className="scroll-mt-24">
      <form onSubmit={handleSubmit} className="w-full" noValidate>
        <label htmlFor="repo-url" className="sr-only">
          GitHub 仓库地址
        </label>
        <div className="flex flex-col gap-2 rounded-[1.7rem] border border-ink/10 bg-surface p-2 shadow-[0_18px_50px_-30px_rgba(24,34,28,0.42)] sm:flex-row sm:items-center">
          <input
            ref={inputRef}
            id="repo-url"
            name="repo-url"
            type="url"
            inputMode="url"
            autoComplete="off"
            spellCheck={false}
            value={url}
            onChange={(event) => setUrl(event.target.value)}
            placeholder="https://github.com/owner/repo"
            className="min-w-0 flex-1 bg-transparent px-4 py-3 font-mono text-[13px] text-ink outline-none placeholder:text-muted/55"
            disabled={pending}
          />
          <button
            type="submit"
            disabled={pending}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-forest px-5 py-3 text-sm font-semibold text-paper transition-colors hover:bg-forest-deep disabled:cursor-wait disabled:bg-forest/70"
          >
            {pending ? "正在体检…" : "开始体检"}
            {!pending ? <ArrowRightIcon className="h-4 w-4" /> : null}
          </button>
        </div>
      </form>
      {error ? (
        <p role="alert" className="mt-3 text-sm leading-6 text-brick">
          {error}
        </p>
      ) : pending ? (
        <p className="mt-3 font-mono text-[10px] uppercase tracking-[0.16em] text-forest">
          Reading repository evidence…
        </p>
      ) : null}
      {examples.length > 0 ? (
        <div className="mt-4 flex flex-wrap items-center gap-x-2.5 gap-y-2 text-xs text-muted">
          <span>或者试试</span>
          {examples.map((example) => (
            <button
              key={example.url}
              type="button"
              onClick={() => chooseExample(example)}
              disabled={pending}
              className="rounded-full border border-line bg-surface/70 px-3 py-1.5 font-mono text-[11px] text-ink/75 transition-colors hover:border-forest/30 hover:text-forest disabled:opacity-50"
            >
              {example.label}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
