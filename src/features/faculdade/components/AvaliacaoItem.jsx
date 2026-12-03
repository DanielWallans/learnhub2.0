import { motion } from 'motion/react';
import { Check, Clock } from 'lucide-react';
import { cn } from '@/lib/utils';
import { QuickDelete } from '@/components/ui/quick-delete';
import { fmt } from '@/features/faculdade/lib/notas';
import { contagemRegressiva, corHex, dataCurta, diasAte, numeroOuNulo, statusAvaliacao, tipoAvaliacao } from '@/features/faculdade/lib/constants';

// Uma avaliação na lista: marcar entregue com um toque, abrir para editar, excluir no "x"
// precisa: nota que falta tirar para chegar à média de aprovação (null quando não se aplica)
export function AvaliacaoItem({ avaliacao, materia, mostrarMateria = true, precisa = null, onAlternar, onAbrir, onExcluir }) {
  const T = tipoAvaliacao(avaliacao.tipo);
  const feita = avaliacao.status !== 'a_fazer';
  const dias = diasAte(avaliacao.data);
  const urgente = !feita && dias !== null && dias <= 3;
  const atrasada = !feita && dias !== null && dias < 0;
  const nota = numeroOuNulo(avaliacao.nota);
  const max = numeroOuNulo(avaliacao.notaMaxima);

  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: 24, transition: { duration: 0.15 } }}
      transition={{ type: 'spring', stiffness: 420, damping: 36 }}
      className="group relative flex items-start gap-3 border-b border-ink-800/70 py-3.5 last:border-0"
    >
      <button
        onClick={() => onAlternar(avaliacao)}
        aria-label={feita ? 'Marcar como a fazer' : 'Marcar como entregue'}
        title={feita ? 'Marcar como a fazer' : 'Marcar como entregue'}
        className={cn(
          "relative mt-0.5 flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-md border-2 transition-colors before:absolute before:-inset-2.5 before:content-['']",
          feita ? 'border-lime bg-lime text-ink-950' : 'border-ink-600 hover:border-ink-300',
        )}
      >
        {feita && <Check className="h-3 w-3" strokeWidth={3.5} />}
      </button>

      <button onClick={() => onAbrir(avaliacao)} className="min-w-0 flex-1 text-left">
        <span className={cn('block text-[15px] leading-snug', feita ? 'text-ink-400' : 'text-ink-50')}>{avaliacao.titulo}</span>
        <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-400">
          {mostrarMateria && materia && (
            <span className="flex min-w-0 items-center gap-1.5">
              <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: corHex(materia.cor) }} />
              <span className="truncate">{materia.nome}</span>
            </span>
          )}
          <span className="flex items-center gap-1">
            <T.icone className="h-3.5 w-3.5" /> {T.nome}
          </span>
          {avaliacao.data && (
            <span className="flex items-center gap-1">
              {dataCurta(avaliacao.data)}
              {avaliacao.hora && (
                <>
                  <Clock className="ml-1 h-3 w-3" /> {avaliacao.hora}
                </>
              )}
            </span>
          )}
          {numeroOuNulo(avaliacao.peso) !== null && <span className="font-mono">peso {avaliacao.peso}</span>}
          {feita && <span>{statusAvaliacao(avaliacao.status).nome}</span>}
        </span>
      </button>

      <div className="flex shrink-0 flex-col items-end gap-1.5">
        {avaliacao.status === 'corrigida' && nota !== null ? (
          <span className="font-mono text-sm text-ink-50">
            {nota.toLocaleString('pt-BR')}
            {max !== null && <span className="text-ink-500">/{max.toLocaleString('pt-BR')}</span>}
          </span>
        ) : (
          !feita && (
            <span
              className={cn(
                'font-mono text-xs',
                atrasada ? 'text-ink-50 underline decoration-ink-500 underline-offset-4' : urgente ? 'text-lime' : 'text-ink-400',
              )}
            >
              {contagemRegressiva(avaliacao.data)}
            </span>
          )
        )}
        {precisa !== null && precisa > 0 && avaliacao.status !== 'corrigida' && (
          <span className="font-mono text-[11px] text-ink-500" title="Nota que falta para chegar à média de aprovação">
            {precisa === Infinity ? 'média fora de alcance' : `precisa ${fmt(precisa, 1)}`}
          </span>
        )}
        <QuickDelete onClick={() => onExcluir(avaliacao)} label="Excluir avaliação" />
      </div>
    </motion.li>
  );
}
