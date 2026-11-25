"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { toPng } from "html-to-image";
import { ArrowLeft, Check, Copy, Download, Loader2 } from "lucide-react";
import type { LastfmProfile } from "@/lib/lastfm";
import type { Roast } from "@/lib/roast";
import EvidencePanel from "./EvidencePanel";
import Logo from "./Logo";

type Async<T> =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; data: T };

async function getJson<T>(input: string, init?: RequestInit): Promise<T> {
  const res = await fetch(input, init);
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(
      data?.error ?? "Algo deu errado. Tenta de novo daqui a pouco.",
    );
  }
  return data as T;
}

export default function RoastResult({ user }: { user: string }) {
  const [profile, setProfile] = useState<Async<LastfmProfile>>({ status: "loading" });
  const [roast, setRoast] = useState<Async<Roast>>({ status: "loading" });

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const data = await getJson<LastfmProfile>(
          `/api/lastfm?user=${encodeURIComponent(user)}`,
        );
        if (cancelled) return;
        setProfile({ status: "ready", data });
      } catch (err) {
        if (!cancelled) setProfile({ status: "error", message: (err as Error).message });
        return;
      }

      try {
        const data = await getJson<Roast>("/api/roast", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ user }),
        });
        if (!cancelled) setRoast({ status: "ready", data });
      } catch (err) {
        if (!cancelled) setRoast({ status: "error", message: (err as Error).message });
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [user]);

  return (
    <div className="flex w-full max-w-2xl flex-col gap-6">
      <Link
        href="/"
        className="flex items-center gap-2 self-start text-sm text-zinc-400 transition hover:text-white"
      >
        <ArrowLeft size={16} aria-hidden /> Roastar outra pessoa
      </Link>

      {profile.status === "loading" && (
        <Loading>Vasculhando os scrobbles de {user}…</Loading>
      )}

      {profile.status === "error" && <ErrorBox message={profile.message} />}

      {profile.status === "ready" && (
        <ResultCard profile={profile.data} roast={roast} />
      )}
    </div>
  );
}

function ResultCard({
  profile,
  roast,
}: {
  profile: LastfmProfile;
  roast: Async<Roast>;
}) {
  const cardRef = useRef<HTMLElement>(null);

  return (
    <>
      <ProfileHeader profile={profile} />

      <article
        ref={cardRef}
        className="flex flex-col gap-6 rounded-3xl border border-zinc-800 bg-[#181818] p-6 sm:p-8"
      >
        <div className="flex items-center justify-between gap-4">
          <p className="text-sm text-zinc-400">
            O roast de{" "}
            <span className="font-semibold text-white">@{profile.user.name}</span>
          </p>
          <span className="flex items-center gap-1.5 text-sm font-bold">
            <Logo size={22} className="text-brand" />
            <span>
              Roast<span className="text-brand">ify</span>
            </span>
          </span>
        </div>

        {roast.status === "loading" && (
          <Loading>Analisando perfil</Loading>
        )}

        {roast.status === "error" && (
          <p role="alert" className="rounded-xl bg-red-950/40 p-4 text-red-300">
            {roast.message}
          </p>
        )}

        {roast.status === "ready" && (
          <>
            <div className="flex flex-col gap-3 text-lg leading-relaxed text-zinc-100">
              {roast.data.roast.split(/\n{2,}/).map((paragraph, i) => (
                <p key={i}>{paragraph}</p>
              ))}
            </div>
            <Scores scores={roast.data.scores} />
            <p className="rounded-2xl border border-brand/40 bg-brand/10 p-4 text-center text-lg font-bold text-brand">
              {roast.data.verdict}
            </p>
          </>
        )}

        <EvidencePanel profile={profile} />

        <p className="text-center text-xs text-zinc-500">
          <a href="https://www.last.fm" target="_blank" rel="noreferrer" className="hover:text-zinc-300">
            powered by AudioScrobbler · dados do Last.fm
          </a>
        </p>
      </article>

      {roast.status === "ready" && (
        <ShareActions roast={roast.data} user={profile.user.name} cardRef={cardRef} />
      )}
    </>
  );
}

function Scores({ scores }: { scores: Roast["scores"] }) {
  if (scores.length === 0) return null;
  return (
    <ul className="flex flex-col gap-3" aria-label="Notas">
      {scores.map((score) => (
        <li key={score.label}>
          <div className="mb-1 flex justify-between text-sm">
            <span className="font-medium">{score.label}</span>
            <span className="font-bold text-brand">{score.value}/100</span>
          </div>
          <div
            className="h-2 overflow-hidden rounded-full bg-zinc-800"
            role="meter"
            aria-label={score.label}
            aria-valuenow={score.value}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className="h-full rounded-full bg-brand"
              style={{ width: `${score.value}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

function ShareActions({
  roast,
  user,
  cardRef,
}: {
  roast: Roast;
  user: string;
  cardRef: React.RefObject<HTMLElement | null>;
}) {
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function copy() {
    const scores = roast.scores.map((s) => `${s.label}: ${s.value}/100`).join("\n");
    const text = `${roast.roast}\n\n${scores}\n\nVeredito: ${roast.verdict}\n\n${window.location.href}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Não deu para copiar. Seleciona o texto na mão mesmo.");
    }
  }

  async function download() {
    if (!cardRef.current) return;
    setDownloading(true);
    setError(null);
    try {
      const dataUrl = await toPng(cardRef.current, {
        pixelRatio: 2,
        backgroundColor: "#121212",
        cacheBust: true,
      });
      const link = document.createElement("a");
      link.download = `roast-${user}.png`;
      link.href = dataUrl;
      link.click();
    } catch {
      setError("Não deu para gerar a imagem. Tenta de novo.");
    } finally {
      setDownloading(false);
    }
  }

  const button =
    "flex items-center justify-center gap-2 rounded-full px-5 py-3 font-semibold transition disabled:opacity-60";

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-col gap-3 sm:flex-row">
        <button
          type="button"
          onClick={copy}
          className={`${button} flex-1 border border-zinc-700 hover:border-brand`}
        >
          {copied ? <Check size={18} aria-hidden /> : <Copy size={18} aria-hidden />}
          {copied ? "Copiado!" : "Copiar roast"}
        </button>
        <button
          type="button"
          onClick={download}
          disabled={downloading}
          className={`${button} flex-1 bg-brand text-black hover:bg-brand-hover`}
        >
          {downloading ? (
            <Loader2 size={18} className="animate-spin" aria-hidden />
          ) : (
            <Download size={18} aria-hidden />
          )}
          Baixar imagem
        </button>
      </div>
      <p role="status" className="text-center text-sm text-red-400">
        {error}
      </p>
    </div>
  );
}

function Loading({ children }: { children: React.ReactNode }) {
  return (
    <p role="status" className="flex items-center justify-center gap-3 py-16 text-zinc-300">
      <Loader2 className="animate-spin text-brand" aria-hidden />
      {children}
    </p>
  );
}

function ErrorBox({ message }: { message: string }) {
  return (
    <div role="alert" className="rounded-2xl border border-red-900 bg-red-950/40 p-6 text-center">
      <p className="text-lg font-semibold text-red-300">{message}</p>
      <Link
        href="/"
        className="mt-4 inline-block rounded-full bg-brand px-5 py-2 font-semibold text-black transition hover:bg-brand-hover"
      >
        Tentar outro username
      </Link>
    </div>
  );
}

function ProfileHeader({ profile }: { profile: LastfmProfile }) {
  const { user } = profile;
  const meta = [
    user.country,
    user.registeredYear && `no Last.fm desde ${user.registeredYear}`,
  ].filter(Boolean);

  return (
    <header className="flex items-center gap-4">
      {/* Last.fm's API terms exclude images, so no profile photo: just the initial. */}
      <div
        aria-hidden
        className="flex size-16 shrink-0 items-center justify-center rounded-full border border-zinc-700 bg-zinc-900 text-2xl font-bold text-brand"
      >
        {user.name.charAt(0).toUpperCase()}
      </div>
      <div>
        <h1 className="text-2xl font-extrabold">
          <a href={user.url} target="_blank" rel="noreferrer" className="hover:underline">
            {user.realName ?? user.name}
          </a>
        </h1>
        <p className="text-sm text-zinc-400">
          @{user.name}
          {meta.length > 0 && ` · ${meta.join(" · ")}`}
        </p>
      </div>
    </header>
  );
}
