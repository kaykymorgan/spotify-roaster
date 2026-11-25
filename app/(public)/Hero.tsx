import { AtSign, CalendarRange, Flame, type LucideIcon } from "lucide-react";
import Logo from "@/components/Logo";
import UsernameForm from "@/components/UsernameForm";

const STEPS: { icon: LucideIcon; title: string; text: string }[] = [
  {
    icon: AtSign,
    title: "Digite seu username",
    text: "Só o seu username do Last.fm. Sem login, sem senha, sem permissão nenhuma.",
  },
  {
    icon: CalendarRange,
    title: "Analisamos seus 6 meses",
    text: "Seus artistas, músicas mais repetidas, gêneros e o que você ouviu por último.",
  },
  {
    icon: Flame,
    title: "Receba seu roast",
    text: "Um roast personalizado e dolorosamente preciso, com notas e veredito final.",
  },
];

export default function Hero() {
  return (
    <section
      className="flex min-h-screen flex-col items-center justify-center gap-6 px-4 py-16 text-center"
      aria-label="Sessão de destaque"
    >
      <div className="flex w-full flex-col items-center justify-center gap-6 text-center">
        <Logo size={90} className="text-brand" />

        <h1 className="text-5xl font-extrabold">
          Roast<span className="text-brand">ify</span>
        </h1>

        <p className="max-w-xl text-lg text-zinc-300">
          Descubra o que seu gosto musical realmente diz sobre você.
        </p>

        <UsernameForm />
      </div>

      <div>
        <h2 className="py-8 text-3xl font-bold">Como funciona?</h2>
        <ol className="mb-6 flex flex-col gap-4 sm:flex-row">
          {STEPS.map(({ icon: Icon, title, text }, i) => (
            <li
              key={title}
              className="mx-auto flex max-w-sm flex-col items-center gap-4 rounded-2xl border border-zinc-800 bg-[#111] p-8 text-center shadow-lg transition hover:border-brand"
            >
              <Icon
                size={48}
                aria-hidden
                className="rounded-xl border border-zinc-800 bg-zinc-900 p-2 text-brand"
              />
              <h3 className="text-2xl font-semibold">
                {i + 1}. {title}
              </h3>
              <p className="text-base leading-relaxed text-zinc-400">{text}</p>
            </li>
          ))}
        </ol>
        <p className="mx-auto max-w-2xl text-sm text-zinc-400">
          Usa Spotify? Conecte o Spotify ao Last.fm em{" "}
          <a
            href="https://www.last.fm/settings/applications"
            target="_blank"
            rel="noreferrer"
            className="text-brand underline-offset-4 hover:underline"
          >
            Configurações → Aplicativos
          </a>{" "}
          para registrar automaticamente tudo o que você ouve.
        </p>
      </div>
    </section>
  );
}
