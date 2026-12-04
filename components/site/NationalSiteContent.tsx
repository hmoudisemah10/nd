import Link from "next/link";
import { getAllYears } from "@/lib/data";
import { LucideIcon } from "@/components/game/LucideIcon";

export interface NationalSiteContentProps {
  bossMode?: boolean;
  reconstructed?: boolean;
}

export function NationalSiteContent({
  bossMode = false,
  reconstructed = false,
}: NationalSiteContentProps) {
  const years = getAllYears().filter((y) => y.annee <= 2026);
  const featured = [
    years.find((y) => y.annee === 2006),
    years.find((y) => y.annee === 2012),
    years.find((y) => y.annee === 2018),
    years.find((y) => y.annee === 2022),
    years.find((y) => y.annee === 2024),
    years.find((y) => y.annee === 2026),
  ].filter((y): y is NonNullable<typeof y> => Boolean(y));

  if (bossMode) {
    return (
      <div
        className={`pointer-events-none relative h-full w-full overflow-hidden bg-[#05030D] holo-grid-bg p-5 text-slate-100 select-none ${
          reconstructed ? "dom-reconstructed" : ""
        }`}
      >
        <div className="mb-4 flex items-center justify-between gap-3 border-b border-[#00F0FF]/20 pb-3">
          <div
            data-breakable="true"
            className="rounded-xl border border-white/15 bg-[#0D0A1C]/90 px-4 py-2 backdrop-blur"
          >
            <p className="text-[10px] uppercase tracking-wider text-[#00F0FF]">
              Notre site national
            </p>
            <p className="text-sm font-extrabold text-white">
              20 ans d&apos;innovations (2006–2026)
            </p>
          </div>
          <div className="flex gap-2">
            <span
              data-breakable="true"
              className="rounded-lg border border-white/15 bg-[#0D0A1C]/90 px-3 py-1.5 text-xs font-semibold text-slate-200"
            >
              Accueil
            </span>
            <span
              data-breakable="true"
              className="rounded-lg border border-white/15 bg-[#0D0A1C]/90 px-3 py-1.5 text-xs font-semibold text-slate-200"
            >
              Innovations
            </span>
            <span
              data-breakable="true"
              className="rounded-lg border border-[#00F0FF]/45 bg-[#00F0FF]/15 px-3 py-1.5 text-xs font-bold text-[#00F0FF]"
            >
              Équipe
            </span>
          </div>
        </div>

        <div className="mb-4 grid grid-cols-3 gap-3">
          <div
            data-breakable="true"
            className="col-span-2 rounded-xl border border-white/10 bg-[#0D0A1C]/80 p-3"
          >
            <span className="inline-block rounded-full bg-[#FF2BD6]/20 px-2 py-0.5 text-[10px] font-bold text-[#FF7BE5]">
              Casse-Site 2027
            </span>
            <h2 className="mt-1 text-base font-black text-white/85">
              Comment la tech a transformé notre monde
            </h2>
          </div>
          <div
            data-breakable="true"
            className="flex flex-col justify-center rounded-xl border border-[#00F0FF]/30 bg-[#0D0A1C]/80 p-3 text-center"
          >
            <p className="text-xs font-bold text-[#00F0FF]">Découvrir</p>
            <p className="text-[11px] text-slate-400">DOM fracturé</p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2.5 opacity-75">
          {featured.map((year) => (
            <div
              key={year.annee}
              data-breakable="true"
              className="rounded-xl border border-white/10 bg-[#0D0A1C]/85 p-2.5"
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-black text-[#00F0FF]">{year.annee}</span>
                <span className="text-[10px] text-slate-400">{year.innovations.length} faits</span>
              </div>
              <p className="mt-1 flex items-center gap-1.5 truncate text-[11px] text-slate-300">
                <LucideIcon
                  idOrKey={year.innovations[0]?.id ?? "ui:sparkles"}
                  fallbackEmoji={year.innovations[0]?.icone}
                  size={13}
                  color="#00F0FF"
                />
                <span className="truncate">{year.innovations[0]?.nom}</span>
              </p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-indigo-950 text-slate-100">
      <header className="border-b border-white/10 bg-slate-950/75 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div data-breakable="true" className="flex items-center gap-3">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/20 text-indigo-300 ring-1 ring-indigo-400/30">
              <LucideIcon idOrKey="ui:zap" size={20} />
            </span>
            <div>
              <p className="text-xs uppercase tracking-widest text-indigo-300">
                Nuit de l&apos;Info — Sujet National
              </p>
              <h1 className="text-lg font-bold text-white">
                20 ans d&apos;innovations (2006 – 2026)
              </h1>
            </div>
          </div>

          <nav className="flex items-center gap-3">
            <Link
              href="/casse-site/frise"
              data-breakable="true"
              className="rounded-lg border border-white/15 px-3.5 py-2 text-sm font-medium text-slate-200 transition hover:border-indigo-400/50 hover:bg-white/5"
            >
              Frise
            </Link>
            <Link
              href="/casse-site"
              data-breakable="true"
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 transition hover:bg-indigo-500"
            >
              Jouer à Casse-Site
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-12">
        <section className="mb-14 rounded-3xl border border-white/10 bg-white/5 p-8 shadow-2xl md:p-12">
          <span
            data-breakable="true"
            className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-300"
          >
            2006 → 2026 • Progrès &amp; Revers de la médaille
          </span>
          <h2
            data-breakable="true"
            className="mt-4 text-3xl font-extrabold tracking-tight text-white md:text-5xl"
          >
            Comment la tech a transformé notre monde en vingt ans.
          </h2>
          <p
            data-breakable="true"
            className="mt-4 max-w-3xl text-base leading-relaxed text-slate-300 md:text-lg"
          >
            Des premiers smartphones tactiles aux vaccins à ARN messager, de CRISPR-Cas9 aux agents
            IA autonomes : chaque avancée majeure apporte des opportunités immenses mais aussi de
            nouveaux défis éthiques et de sécurité.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <Link
              href="/casse-site"
              data-breakable="true"
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 to-cyan-500 px-6 py-3.5 text-base font-bold text-white shadow-xl shadow-indigo-500/25 transition hover:brightness-110"
            >
              <LucideIcon idOrKey="ui:building" size={18} />
              <span>Découvrir Casse-Site : 2006 → 2027</span>
            </Link>
            <Link
              href="/casse-site/jouer?annee=2006&demo=1"
              data-breakable="true"
              className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-slate-900/70 px-5 py-3.5 text-sm font-semibold text-slate-200 transition hover:border-cyan-400/50 hover:text-white"
            >
              Lancer une démo rapide
            </Link>
          </div>
        </section>

        <section>
          <div data-breakable="true" className="mb-6 flex items-end justify-between">
            <div>
              <h3 className="text-2xl font-bold text-white">Repères chronologiques</h3>
              <p className="text-sm text-slate-400">
                Aperçu de quelques années marquantes issues de notre base documentaire.
              </p>
            </div>
            <Link
              href="/casse-site/frise"
              className="text-sm font-semibold text-indigo-300 hover:text-indigo-200"
            >
              Voir les 22 années →
            </Link>
          </div>

          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {featured.map((year) => (
              <article
                key={year.annee}
                data-breakable="true"
                className="flex flex-col justify-between rounded-2xl border border-white/10 bg-slate-900/70 p-6 transition hover:border-indigo-400/40"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-2xl font-black text-indigo-300">{year.annee}</span>
                    <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-xs text-slate-300">
                      {year.theme}
                    </span>
                  </div>
                  <ul className="mt-4 space-y-2.5 text-sm">
                    {year.innovations.slice(0, 3).map((inn) => (
                      <li key={inn.id} className="flex items-start gap-2.5">
                        <span className="mt-0.5 text-indigo-300">
                          <LucideIcon idOrKey={inn.id} fallbackEmoji={inn.icone} size={16} />
                        </span>
                        <div>
                          <span className="font-semibold text-slate-100">{inn.nom}</span>
                          <span
                            className={`ml-2 inline-block rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                              inn.type === "positive"
                                ? "bg-emerald-500/20 text-emerald-300"
                                : "bg-rose-500/20 text-rose-300"
                            }`}
                          >
                            {inn.type === "positive" ? "+" : "−"}
                          </span>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>

                <Link
                  href={`/casse-site/jouer?annee=${year.annee}&demo=1`}
                  className="mt-5 inline-flex items-center justify-center rounded-lg border border-indigo-400/30 bg-indigo-500/10 px-3 py-2 text-xs font-semibold text-indigo-200 transition hover:bg-indigo-500/20"
                >
                  Jouer l&apos;année {year.annee}
                </Link>
              </article>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
