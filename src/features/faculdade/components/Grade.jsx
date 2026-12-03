import { MapPin } from 'lucide-react';
import { cn } from '@/lib/utils';
import { DIAS, aulaAgora, corHex, paraMinutos } from '@/features/faculdade/lib/constants';

const PX_POR_MIN = 1.1;

function RotuloAgora() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-lime px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-ink-950">
      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-ink-950" /> agora
    </span>
  );
}

// Grade de segunda a sábado com as aulas das matérias ativas
export function Grade({ aulas, agora, onAbrir }) {
  const hoje = agora.getDay();
  const inicio = Math.floor(Math.min(...aulas.map((a) => paraMinutos(a.inicio))) / 60) * 60;
  const fim = Math.ceil(Math.max(...aulas.map((a) => paraMinutos(a.fim))) / 60) * 60;
  const horas = [];
  for (let m = inicio; m <= fim; m += 60) horas.push(m);
  const altura = (fim - inicio) * PX_POR_MIN;
  const minAgora = agora.getHours() * 60 + agora.getMinutes();

  return (
    <>
      {/* Computador e tablet: quadro proporcional ao horário */}
      <div className="hidden overflow-x-auto md:block">
        <div className="grid min-w-[720px] grid-cols-[48px_repeat(6,minmax(0,1fr))] gap-x-2">
          <div />
          {DIAS.map((d) => (
            <div key={d.valor} className={cn('pb-3 text-center text-xs font-medium', d.valor === hoje ? 'text-lime' : 'text-ink-400')}>
              {d.nome}
            </div>
          ))}

          <div className="relative" style={{ height: altura }}>
            {horas.map((m) => (
              <span key={m} className="absolute right-2 -translate-y-1/2 font-mono text-[10px] text-ink-500" style={{ top: (m - inicio) * PX_POR_MIN }}>
                {String(m / 60).padStart(2, '0')}h
              </span>
            ))}
          </div>

          {DIAS.map((d) => (
            <div key={d.valor} className={cn('relative rounded-xl border border-ink-800/70', d.valor === hoje ? 'bg-ink-900' : 'bg-ink-950')} style={{ height: altura }}>
              {horas.slice(1, -1).map((m) => (
                <span key={m} className="absolute inset-x-0 border-t border-dashed border-ink-800/70" style={{ top: (m - inicio) * PX_POR_MIN }} />
              ))}
              {d.valor === hoje && minAgora > inicio && minAgora < fim && (
                <span className="absolute inset-x-0 z-10 border-t border-lime" style={{ top: (minAgora - inicio) * PX_POR_MIN }} />
              )}
              {aulas
                .filter((a) => a.diaSemana === d.valor)
                .map((a) => {
                  const ativa = aulaAgora(a, agora);
                  const top = (paraMinutos(a.inicio) - inicio) * PX_POR_MIN;
                  const h = (paraMinutos(a.fim) - paraMinutos(a.inicio)) * PX_POR_MIN;
                  return (
                    <button
                      key={a.chave}
                      onClick={() => onAbrir(a.materia)}
                      className={cn(
                        'absolute inset-x-1 overflow-hidden rounded-lg border-l-[3px] bg-ink-850 px-2 py-1.5 text-left transition-colors hover:bg-ink-800',
                        ativa && 'ring-2 ring-lime'
                      )}
                      style={{ top: top + 1, height: Math.max(h - 2, 22), borderLeftColor: corHex(a.materia.cor) }}
                      title={`${a.materia.nome} · ${a.inicio}–${a.fim}${a.local ? ` · ${a.local}` : ''}`}
                    >
                      <span className="block truncate text-xs font-medium text-ink-50">{a.materia.nome}</span>
                      {h > 40 && (
                        <span className="block truncate font-mono text-[10px] text-ink-400">
                          {a.inicio}–{a.fim}
                        </span>
                      )}
                      {h > 62 && (a.local || a.materia.sala) && <span className="block truncate text-[10px] text-ink-500">{a.local || a.materia.sala}</span>}
                      {ativa && h > 80 && (
                        <span className="mt-1 block">
                          <RotuloAgora />
                        </span>
                      )}
                    </button>
                  );
                })}
            </div>
          ))}
        </div>
      </div>

      {/* Celular: lista por dia, começando por hoje */}
      <div className="flex flex-col gap-6 md:hidden">
        {[...DIAS]
          .sort((a, b) => ((a.valor - hoje + 7) % 7) - ((b.valor - hoje + 7) % 7))
          .map((d) => {
            const doDia = aulas.filter((a) => a.diaSemana === d.valor);
            if (!doDia.length) return null;
            return (
              <section key={d.valor}>
                <h3 className={cn('mb-2 text-sm font-medium', d.valor === hoje ? 'text-lime' : 'text-ink-200')}>
                  {d.nome}
                  {d.valor === hoje && <span className="ml-2 text-xs font-normal text-ink-400">hoje</span>}
                </h3>
                <ul className="flex flex-col gap-2">
                  {doDia.map((a) => {
                    const ativa = aulaAgora(a, agora);
                    return (
                      <li key={a.chave}>
                        <button
                          onClick={() => onAbrir(a.materia)}
                          className={cn(
                            'flex w-full items-center gap-3 rounded-xl border border-ink-800 bg-ink-900 p-3 text-left',
                            ativa && 'border-lime/60'
                          )}
                        >
                          <span className="h-10 w-1 shrink-0 rounded-full" style={{ backgroundColor: corHex(a.materia.cor) }} />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-medium text-ink-50">{a.materia.nome}</span>
                            <span className="mt-0.5 flex items-center gap-2 text-xs text-ink-400">
                              <span className="font-mono">
                                {a.inicio}–{a.fim}
                              </span>
                              {(a.local || a.materia.sala) && (
                                <span className="flex min-w-0 items-center gap-1 truncate">
                                  <MapPin className="h-3 w-3 shrink-0" /> {a.local || a.materia.sala}
                                </span>
                              )}
                            </span>
                          </span>
                          {ativa && <RotuloAgora />}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
      </div>
    </>
  );
}
