"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Flame } from "lucide-react";

export default function UsernameForm() {
  const router = useRouter();
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const user = value.trim().replace(/^@+/, "");
    if (!user) {
      setError("Digite seu username do Last.fm.");
      return;
    }
    setError(null);
    router.push(`/roast/${encodeURIComponent(user)}`);
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex w-full max-w-md flex-col gap-2"
      noValidate
    >
      <label htmlFor="lastfm-user" className="sr-only">
        Seu username do Last.fm
      </label>
      <div className="flex flex-col gap-3 sm:flex-row">
        <input
          id="lastfm-user"
          name="user"
          type="text"
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          placeholder="Seu username do Last.fm"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "lastfm-user-error" : undefined}
          className="flex-1 rounded-full border border-zinc-700 bg-zinc-900 px-5 py-3 text-white placeholder:text-zinc-500 outline-none transition focus:border-spgreen"
        />
        <button
          type="submit"
          className="flex items-center justify-center gap-2 rounded-full bg-spgreen px-6 py-3 font-semibold text-black transition hover:bg-sphover"
        >
          <Flame size={20} aria-hidden />
          Me roasta
        </button>
      </div>
      {error && (
        <p id="lastfm-user-error" role="alert" className="text-sm text-red-400">
          {error}
        </p>
      )}
    </form>
  );
}
