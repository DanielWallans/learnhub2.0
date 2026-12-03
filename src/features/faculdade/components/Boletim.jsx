import { AlertTriangle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { corHex, numeroOuNulo } from '@/features/faculdade/lib/constants';
import { calcularMedia, coeficiente, fmt, resumoFaltas } from '@/features/faculdade/lib/notas';
import { SituacaoBadge } from '@/features/faculdade/components/Desempenho';

// Resumo do semestre: média, situação e faltas de cada matéria, e o CR pelos créditos
export function Boletim({ materias, avaliacoes, faltas, onAbrir }) {
  const linhas = materias.map((m) => {
    const calc = calcularMedia(
      m,
      avaliacoes.filter((a) => a.materiaId === m.id),
    );
    return {
      materia: m,
      calc,
      media: calc.erro ? null : calc.atual,
      creditos: numeroOuNulo(m.creditos),
      faltas: resumoFaltas(
        m,
        faltas.filter((f) => f.materiaId === m.id),
      ),
    };
  });
  const { cr, creditos, consideradas } = coeficiente(linhas);
  const parcial = linhas.some((l) => l.media !== null && !l.calc.final && l.creditos);

  return (
    <div>
      <div className="flex flex-wrap items-end gap-x-10 gap-y-4 border-b border-ink-800 pb-6">
        <div>
          <p className="text-xs text-ink-400">Coeficiente (CR){parcial ? ', parcial' : ''}</p>
          <p className="mt-1 font-mono text-4xl tracking-tight text-lime tabular-nums">{fmt(cr)}</p>
        </div>
        <p className="max-w-md text-xs leading-relaxed text-ink-500">
          {consideradas
            ? `Média das ${consideradas} ${consideradas === 1 ? 'matéria' : 'matérias'} com nota, ponderada por ${fmt(creditos, 1)} créditos.`
            : 'Aparece quando as matérias têm créditos informados e ao menos uma nota corrigida.'}
          {parcial && ' Inclui médias de matérias ainda em andamento.'}
        </p>
      </div>

      {/* Tabela no computador */}
      <table className="mt-2 hidden w-full text-sm md:table">
        <thead>
          <tr className="text-left text-xs text-ink-500">
            <th className="py-3 font-normal">Matéria</th>
            <th className="py-3 text-right font-normal">Créditos</th>
            <th className="py-3 text-right font-normal">Média</th>
            <th className="py-3 pl-6 font-normal">Situação</th>
            <th className="py-3 text-right font-normal">Faltas</th>
          </tr>
        </thead>
        <tbody>
          {linhas.map(({ materia: m, calc, media, creditos: cred, faltas: f }) => (
            <tr key={m.id} onClick={() => onAbrir(m)} className="cursor-pointer border-t border-ink-800/70 transition-colors hover:bg-ink-900">
              <td className="py-3 pr-4">
                <span className="flex items-center gap-2.5">
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: corHex(m.cor) }} />
                  <span className="text-ink-50">{m.nome}</span>
                </span>
              </td>
              <td className="py-3 text-right font-mono text-ink-300">{fmt(cred, 1)}</td>
              <td className="py-3 text-right font-mono text-ink-50">
                {calc.erro ? <span className="text-xs text-ink-400">fórmula com erro</span> : fmt(media)}
                {media !== null && !calc.final && <span className="ml-1 text-[10px] text-ink-500">parcial</span>}
              </td>
              <td className="py-3 pl-6">{calc.situacao ? <SituacaoBadge situacao={calc.situacao} /> : <span className="text-xs text-ink-500">—</span>}</td>
              <td className={cn('py-3 text-right font-mono', f.alerta ? 'text-ink-50' : 'text-ink-300')}>
                {f.alerta && <AlertTriangle className="mr-1.5 inline h-3.5 w-3.5 -translate-y-px" />}
                {fmt(f.usadas, 1)}
                {f.limite !== null && <span className="text-ink-500">/{fmt(f.limite, 1)}</span>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Lista no celular */}
      <ul className="mt-2 md:hidden">
        {linhas.map(({ materia: m, calc, media, creditos: cred, faltas: f }) => (
          <li key={m.id} className="border-b border-ink-800/70 last:border-0">
            <button onClick={() => onAbrir(m)} className="flex w-full items-center gap-3 py-3.5 text-left">
              <span className="h-9 w-1 shrink-0 rounded-full" style={{ backgroundColor: corHex(m.cor) }} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm text-ink-50">{m.nome}</span>
                <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-400">
                  {calc.situacao && <SituacaoBadge situacao={calc.situacao} />}
                  <span className={cn('font-mono', f.alerta && 'text-ink-50')}>
                    {f.alerta && <AlertTriangle className="mr-1 inline h-3 w-3 -translate-y-px" />}
                    {fmt(f.usadas, 1)}
                    {f.limite !== null && `/${fmt(f.limite, 1)}`} faltas
                  </span>
                  {cred !== null && <span className="font-mono">{fmt(cred, 1)} cr</span>}
                </span>
              </span>
              <span className="shrink-0 text-right font-mono text-lg text-ink-50">
                {calc.erro ? '!' : fmt(media)}
                {media !== null && !calc.final && <span className="block text-[10px] text-ink-500">parcial</span>}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
