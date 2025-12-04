"use client";

import Image from "next/image";
import { FaSpotify } from "react-icons/fa";
import { LogIn, Lightbulb, Flame } from "lucide-react";

export default function Hero() {
  return (
    <section
      className="flex flex-col items-center justify-center text-center gap-6 py-16 min-h-screen"
      aria-label="Sessão de destaque"
    >
      <div className="flex flex-col items-center justify-center text-center gap-6">
        <Image
          src="/Logo.png"
          alt="Logo da aplicação Spotify Roast Analyzer"
          width={90}
          height={90}
        />

        <h1 className="text-5xl font-extrabold">
          Spotify <span className="text-spgreen">Roast Analyzer</span>
        </h1>

        <p className="text-zinc-300 text-lg max-w-xl">
          Descubra o que seu gosto musical realmente diz sobre você.
        </p>

        <button
          className="flex items-center gap-2 bg-spgreen px-6 py-3 rounded-full text-black font-semibold hover:bg-sphover transition"
          aria-label="Conectar sua conta do Spotify"
        >
          <FaSpotify size={20} />
          Conectar com Spotify
        </button>
      </div>

      <div>
        <h2 className="py-8 text-3xl font-bold">Como funciona?</h2>
        <div className="flex gap-4 sm:flex-row flex-col mb-10">
          <article className="flex flex-col items-center text-center bg-[#111] border border-zinc-800 rounded-2xl p-8 gap-4 max-w-sm mx-auto hover:border-spgreen transition">
            <LogIn
              size={48}
              className="text-spgreen p-2 rounded-xl bg-zinc-900 border border-zinc-800"
            />
            <h2 className="text-2xl font-semibold">Conecte sua Conta</h2>
            <p className="text-zinc-400 text-base leading-relaxed">
              Nós pegamos seus top artistas, músicas mais ouvidas e últimas
              faixas tocadas.
            </p>
          </article>

          <article className="flex flex-col items-center text-center bg-[#111] border border-zinc-800 rounded-2xl p-8 shadow-lg gap-4 max-w-sm mx-auto hover:border-spgreen transition">
            <Lightbulb
              size={48}
              className="text-spgreen p-2 rounded-xl bg-zinc-900 border border-zinc-800"
            />
            <h2 className="text-2xl font-semibold">Análise Inteligente</h2>
            <p className="text-zinc-400 text-base leading-relaxed">
              Processamos seus dados para entender quem você realmente é
              musicalmente.
            </p>
          </article>

          <article className="flex flex-col items-center text-center bg-[#111] border border-zinc-800 rounded-2xl p-8 shadow-lg gap-4 max-w-sm mx-auto hover:border-spgreen transition">
            <Flame
              size={48}
              className="text-spgreen p-2 rounded-xl bg-zinc-900 border border-zinc-800"
            />
            <h2 className="text-2xl font-semibold">Receba Seu Roast</h2>
            <p className="text-zinc-400 text-base leading-relaxed">
              Geramos um roast personalizado e dolorosamente preciso sobre o seu
              gosto.
            </p>
          </article>
        </div>
      </div>
    </section>
  );
}
