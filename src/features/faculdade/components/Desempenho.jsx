import { AnimatePresence, motion } from 'motion/react';
import { AlertTriangle, CalendarX2, Plus, Sigma } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Section } from '@/components/ui/primitives';
import { QuickDelete } from '@/components/ui/quick-delete';
import { dataCurta } from '@/features/faculdade/lib/constants';
import { SITUACOES, fmt, quantidadeDe } from '@/features/faculdade/lib/notas';

export function SituacaoBadge({ situacao, className }) {
  const s = SITUACOES[situacao];
  if (!s) return null;
  return <span className={cn('inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold', s.classe, className)}>{s.nome}</span>;
}

// Média atual, situação e quanto falta, a partir das notas e da regra da matéria
export function NotasSection({ calculo, onEditar }) {
  const { modo, meta, atual, precisa, situacao, final, erro, faltamNotas, corrigidas, pendentes, escala } = calculo;
  return (
    <Section
      title="Notas"
      icon={Sigma}
      description={modo === 'formula' ? 'Pela sua fórmula.' : 'Média ponderada pelos pesos.'}
      action={situacao && <SituacaoBadge situacao={situacao} />}
    >
      {erro ? (
        <p className="text-sm text-ink-200">
          {erro}{' '}
          <button onClick={onEditar} className="text-ink-50 underline decoration-ink-600 underline-offset-4 hover:decoration-ink-200">
            Corrigir a fórmula
          </button>
        </p>
      ) : (
        <>
          <div className="flex flex-wrap items-end gap-x-8 gap-y-4">
            <div>
              <p className="text-xs text-ink-400">{final ? 'Média final' : 'Média até agora'}</p>
              <p className="mt-1 font-mono text-3xl tracking-tight text-ink-50 tabular-nums">{fmt(atual)}</p>
            </div>
            <div>
              <p className="text-xs text-ink-400">Para aprovação</p>
              <p className="mt-1 font-mono text-xl text-ink-200 tabular-nums">{meta === null ? '—' : fmt(meta)}</p>
            </div>
            <div>
              <p className="text-xs text-ink-400">Corrigidas</p>
              <p className="mt-1 font-mono text-xl text-ink-200 tabular-nums">
                {corrigidas.length}
                <span className="text-ink-500">/{corrigidas.length + pendentes.length}</span>
              </p>
            </div>
          </div>

          <div className="mt-4 text-sm text-ink-300">
            {meta === null ? (
              <p>
                Defina a média para aprovação para ver quanto precisa tirar.{' '}
                <button onClick={onEditar} className="text-ink-50 underline decoration-ink-600 underline-offset-4 hover:decoration-ink-200">
                  Definir
                </button>
              </p>
            ) : final ? null : precisa === null ? (
              <p>Cadastre as avaliações da matéria para calcular quanto falta.</p>
            ) : precisa <= 0 ? (
              <p>Mesmo tirando zero no que falta, você chega à média.</p>
            ) : precisa === Infinity ? (
              <p>Com a sua fórmula, nenhuma nota no que falta chega à média.</p>
            ) : (
              <p>
                Precisa tirar <span className="font-mono text-lime">{fmt(precisa, 1)}</span> em média{' '}
                {modo === 'formula' && faltamNotas.length
                  ? `em ${faltamNotas.join(', ')}`
                  : `nas ${pendentes.length === 1 ? 'avaliação restante' : `${pendentes.length} avaliações restantes`}`}
                {escala !== null && precisa > escala && <span className="text-ink-50">, acima da nota máxima ({fmt(escala)})</span>}.
              </p>
            )}
            {!corrigidas.length && !erro && <p className="mt-1 text-xs text-ink-500">As notas entram quando a avaliação é marcada como corrigida.</p>}
          </div>
        </>
      )}
    </Section>
  );
}

// Faltas usadas contra o limite que o estudante definiu
export function FaltasSection({ faltas, resumo, onRegistrar, onExcluir, onEditar }) {
  const { usadas, limite, pct, restantes, alerta, estourou } = resumo;
  const ordenadas = [...faltas].sort((a, b) => (b.data || '').localeCompare(a.data || ''));
  return (
    <Section
      title="Faltas"
      icon={CalendarX2}
      action={
        <Button size="sm" variant="outline" onClick={onRegistrar}>
          <Plus /> Registrar
        </Button>
      }
    >
      <p className="font-mono text-2xl tracking-tight text-ink-50 tabular-nums">
        {fmt(usadas, 1)}
        {limite !== null && <span className="text-ink-500"> / {fmt(limite, 1)}</span>}
      </p>
      {limite !== null ? (
        <>
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-ink-800">
            <div
              className={cn('h-full rounded-full transition-all', alerta ? 'bg-ink-50' : 'bg-lime')}
              style={{ width: `${Math.min(100, (pct || 0) * 100)}%` }}
            />
          </div>
          {estourou ? (
            <p className="mt-3 flex items-start gap-2 text-sm text-ink-50">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /> Passou do limite em {fmt(usadas - limite, 1)}.
            </p>
          ) : alerta ? (
            <p className="mt-3 flex items-start gap-2 text-sm text-ink-50">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /> Já usou {Math.round(pct * 100)}% do limite. Restam {fmt(restantes, 1)}.
            </p>
          ) : (
            <p className="mt-2 text-xs text-ink-500">Restam {fmt(restantes, 1)}.</p>
          )}
        </>
      ) : (
        <p className="mt-2 text-xs text-ink-500">
          Sem limite definido.{' '}
          <button onClick={onEditar} className="text-ink-200 underline decoration-ink-600 underline-offset-4 hover:decoration-ink-200">
            Definir limite
          </button>
        </p>
      )}

      {ordenadas.length > 0 && (
        <ul className="mt-4 border-t border-ink-800/70">
          <AnimatePresence initial={false}>
            {ordenadas.map((f) => (
              <motion.li
                key={f.id}
                layout
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, x: 24, transition: { duration: 0.15 } }}
                className="group relative flex items-center gap-3 border-b border-ink-800/70 py-2.5 text-sm last:border-0"
              >
                <span className="w-16 shrink-0 text-ink-200">{f.data ? dataCurta(f.data) : 'sem data'}</span>
                <span className="min-w-0 flex-1 truncate text-xs text-ink-400">{f.observacao}</span>
                <span className="shrink-0 font-mono text-xs text-ink-300">{fmt(quantidadeDe(f), 1)}</span>
                <QuickDelete onClick={() => onExcluir(f)} label="Excluir falta" />
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      )}
    </Section>
  );
}
