import { useState } from 'react';
import { BarChart3, Flame, Layers, Play, Target, Timer } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Section } from '@/components/ui/primitives';
import { Pomodoro } from '@/features/faculdade/components/Pomodoro';
import { Revisao } from '@/features/faculdade/components/Revisao';
import { corHex, numeroOuNulo } from '@/features/faculdade/lib/constants';
import { horasTexto, inicioDaSemana, minutosPorMateria, minutosPorSemana, paraRevisar, sequenciaDias } from '@/features/faculdade/lib/estudo';

const NEUTRA = '#6E6E7A';

// Aba Estudo: Pomodoro, revisão dos flashcards de todas as matérias e horas estudadas
export function Estudo({ materias, flashcards, sessoes, uid, onAbrirMateria }) {
  const [revisando, setRevisando] = useState(null);
  const materiaPorId = Object.fromEntries(materias.map((m) => [m.id, m]));
  const ativas = materias.filter((m) => !m.arquivada);
  const validos = flashcards.filter((c) => materiaPorId[c.materiaId]);
  const paraHoje = validos.filter((c) => paraRevisar(c));
  const porMateriaHoje = ativas.map((m) => ({ materia: m, n: paraHoje.filter((c) => c.materiaId === m.id).length })).filter((x) => x.n > 0);

  const semana = minutosPorMateria(sessoes, inicioDaSemana());
  const linhasSemana = Object.entries(semana)
    .map(([id, min]) => ({ id, min, materia: materiaPorId[id] }))
    .sort((a, b) => b.min - a.min);
  const maxSemana = Math.max(1, ...linhasSemana.map((l) => l.min));
  const totalSemana = linhasSemana.reduce((s, l) => s + l.min, 0);
  const semanas = minutosPorSemana(sessoes, 6);
  const maxSemanas = Math.max(1, ...semanas.map((s) => s.minutos));
  const total = sessoes.reduce((s, x) => s + (Number(x.minutos) || 0), 0);
  const seq = sequenciaDias(sessoes);
  const metas = ativas
    .filter((m) => numeroOuNulo(m.metaHorasSemana) > 0)
    .map((m) => ({ materia: m, meta: numeroOuNulo(m.metaHorasSemana) * 60, feito: semana[m.id] || 0 }));

  if (revisando) return <Revisao cartoes={revisando} materiaPorId={materiaPorId} onFechar={() => setRevisando(null)} />;

  return (
    <div className="grid gap-12 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
      <div className="flex flex-col gap-12">
        <Section title="Pomodoro" icon={Timer} description="Tempo de foco e pausa do seu jeito.">
          <Pomodoro materias={ativas} uid={uid} />
        </Section>

        <Section
          title="Revisão de hoje"
          icon={Layers}
          action={
            paraHoje.length > 0 && (
              <Button size="sm" onClick={() => setRevisando(paraHoje)}>
                <Play /> Revisar tudo ({paraHoje.length})
              </Button>
            )
          }
        >
          {!validos.length ? (
            <p className="text-sm text-ink-400">Crie flashcards na aba Flashcards de cada matéria para revisar aqui.</p>
          ) : !paraHoje.length ? (
            <p className="text-sm text-ink-400">Nada para revisar hoje. Os cartões voltam no dia marcado.</p>
          ) : (
            <ul className="flex flex-col">
              {porMateriaHoje.map(({ materia: m, n }) => (
                <li key={m.id} className="flex items-center gap-3 border-b border-ink-800/70 py-3 last:border-0">
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: corHex(m.cor) }} />
                  <button onClick={() => onAbrirMateria(m)} className="min-w-0 flex-1 truncate text-left text-sm text-ink-50 hover:underline">
                    {m.nome}
                  </button>
                  <span className="font-mono text-xs text-ink-400">{n}</span>
                  <Button size="sm" variant="outline" onClick={() => setRevisando(paraHoje.filter((c) => c.materiaId === m.id))}>
                    Revisar
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </Section>
      </div>

      <div className="flex flex-col gap-12">
        <Section title="Sequência" icon={Flame}>
          {seq.atual > 0 ? (
            <div className="flex items-baseline gap-3">
              <span className="font-mono text-4xl tracking-tight text-lime tabular-nums">{seq.atual}</span>
              <span className="text-sm text-ink-300">
                {seq.atual === 1 ? 'dia seguido estudando' : 'dias seguidos estudando'}
                {!seq.estudouHoje && <span className="block text-xs text-ink-500">Estude hoje para não perder a sequência.</span>}
                {seq.recorde > seq.atual && <span className="block text-xs text-ink-500">Recorde: {seq.recorde} dias</span>}
              </span>
            </div>
          ) : (
            <p className="text-sm text-ink-400">
              Cada dia com uma sessão do Pomodoro conta para a sequência.
              {seq.recorde > 0 && ` Seu recorde é de ${seq.recorde} ${seq.recorde === 1 ? 'dia' : 'dias'}.`}
            </p>
          )}
        </Section>

        {metas.length > 0 && (
          <Section title="Metas da semana" icon={Target}>
            <ul className="flex flex-col gap-3">
              {metas.map(({ materia: m, meta, feito }) => (
                <li key={m.id}>
                  <div className="flex items-center justify-between gap-3 text-sm">
                    <button onClick={() => onAbrirMateria(m)} className="truncate text-left text-ink-100 hover:underline">
                      {m.nome}
                    </button>
                    <span className={`shrink-0 font-mono text-xs ${feito >= meta ? 'text-lime' : 'text-ink-300'}`}>
                      {horasTexto(feito)} / {horasTexto(meta)}
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-ink-800">
                    <div className="h-full rounded-full" style={{ width: `${Math.min(1, feito / meta) * 100}%`, backgroundColor: corHex(m.cor) }} />
                  </div>
                </li>
              ))}
            </ul>
          </Section>
        )}

        <Section title="Horas estudadas" icon={BarChart3} description={sessoes.length ? `${horasTexto(total)} no total.` : undefined}>
          {!sessoes.length ? (
            <p className="text-sm text-ink-400">As sessões do Pomodoro aparecem aqui, por matéria e por semana.</p>
          ) : (
            <div className="flex flex-col gap-10">
              <div>
                <p className="flex items-baseline justify-between text-xs text-ink-400">
                  <span>Esta semana, por matéria</span>
                  <span className="font-mono text-ink-200">{horasTexto(totalSemana)}</span>
                </p>
                {linhasSemana.length ? (
                  <ul className="mt-3 flex flex-col gap-3">
                    {linhasSemana.map((l) => (
                      <li key={l.id || 'sem'}>
                        <div className="flex items-center justify-between gap-3 text-sm">
                          <span className="truncate text-ink-100">{l.materia ? l.materia.nome : l.id ? 'Matéria excluída' : 'Sem matéria'}</span>
                          <span className="shrink-0 font-mono text-xs text-ink-300">{horasTexto(l.min)}</span>
                        </div>
                        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-ink-800">
                          <div
                            className="h-full rounded-full"
                            style={{ width: `${(l.min / maxSemana) * 100}%`, backgroundColor: l.materia ? corHex(l.materia.cor) : NEUTRA }}
                          />
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-3 text-sm text-ink-400">Nenhuma sessão nesta semana ainda.</p>
                )}
              </div>

              <div>
                <p className="text-xs text-ink-400">Últimas 6 semanas</p>
                <div className="mt-3 flex h-32 items-end gap-2" role="img" aria-label="Horas estudadas por semana">
                  {semanas.map((s, i) => {
                    const atual = i === semanas.length - 1;
                    const [, mes, dia] = s.inicio.split('-');
                    return (
                      <div key={s.inicio} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
                        <span className="font-mono text-[10px] text-ink-400">{s.minutos ? horasTexto(s.minutos) : ''}</span>
                        <div
                          className={atual ? 'w-full rounded-t-md bg-lime' : 'w-full rounded-t-md bg-ink-700'}
                          style={{ height: `${Math.max(s.minutos ? 4 : 1, (s.minutos / maxSemanas) * 80)}%` }}
                          title={`Semana de ${dia}/${mes}: ${horasTexto(s.minutos)}`}
                        />
                        <span className={atual ? 'text-[10px] text-lime' : 'text-[10px] text-ink-500'}>
                          {dia}/{mes}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </Section>
      </div>
    </div>
  );
}
