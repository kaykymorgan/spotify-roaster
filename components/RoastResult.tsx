"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, Loader2 } from "lucide-react";
import type { LastfmProfile } from "@/lib/lastfm";
import EvidencePanel from "./EvidencePanel";

type State =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; profile: LastfmProfile };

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
  const [state, setState] = useState<State>({ status: "loading" });

  useEffect(() => {
    let cancelled = false;
    getJson<LastfmProfile>(`/api/lastfm?user=${encodeURIComponent(user)}`)
      .then((profile) => !cancelled && setState({ status: "ready", profile }))
      .catch(
        (err: Error) =>
          !cancelled && setState({ status: "error", message: err.message }),
      );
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

      {state.status === "loading" && (
        <p
          role="status"
          className="flex items-center justify-center gap-3 py-24 text-zinc-300"
        >
          <Loader2 className="animate-spin text-spgreen" aria-hidden />
          Vasculhando os scrobbles de {user}…
        </p>
      )}

      {state.status === "error" && (
        <div
          role="alert"
          className="rounded-2xl border border-red-900 bg-red-950/40 p-6 text-center"
        >
          <p className="text-lg font-semibold text-red-300">{state.message}</p>
          <Link
            href="/"
            className="mt-4 inline-block rounded-full bg-spgreen px-5 py-2 font-semibold text-black transition hover:bg-sphover"
          >
            Tentar outro username
          </Link>
        </div>
      )}

      {state.status === "ready" && (
        <>
          <ProfileHeader profile={state.profile} />
          <article className="flex flex-col gap-6 rounded-3xl border border-zinc-800 bg-[#181818] p-6 sm:p-8">
            <EvidencePanel profile={state.profile} />
          </article>
        </>
      )}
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
      {user.image ? (
        <Image
          src={user.image}
          alt={`Foto de ${user.name}`}
          width={64}
          height={64}
          className="rounded-full border border-zinc-700"
        />
      ) : (
        <div
          aria-hidden
          className="flex size-16 items-center justify-center rounded-full border border-zinc-700 bg-zinc-900 text-2xl font-bold text-spgreen"
        >
          {user.name.charAt(0).toUpperCase()}
        </div>
      )}
      <div>
        <h1 className="text-2xl font-extrabold">
          <a
            href={user.url}
            target="_blank"
            rel="noreferrer"
            className="hover:underline"
          >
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
