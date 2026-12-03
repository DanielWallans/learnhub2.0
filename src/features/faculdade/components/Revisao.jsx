import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, PartyPopper, Sparkles } from 'lucide-react';
import { useCopiarPedido } from '@/features/faculdade/components/IA';
import { pedidoExplicacao } from '@/features/faculdade/lib/ia';
import { db, doc, updateDoc } from '@/lib/db';
import { COL } from '@/lib/collections';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { useFeedback } from '@/components/ui/feedback';
import { corHex } from '@/features/faculdade/lib/constants';
import { RESPOSTAS, revisar, rotuloIntervalo } from '@/features/faculdade/lib/estudo';

// Sessão de revisão: mostra a frente, revela o verso e agenda a próxima revisão pela resposta.
// Cartão errado volta para o fim da fila desta sessão.
export function Revisao({ cartoes, materiaPorId = {}, onFechar }) {
  const { toast } = useFeedback();
  const copiarPedido = useCopiarPedido();
  const [fila, setFila] = useState(() => cartoes.map((c) => c.id));
  const [estados, setEstados] = useState(() => Object.fromEntries(cartoes.map((c) => [c.id, c])));
  const [virado, setVirado] = useState(false);
  const [feitos, setFeitos] = useState(0);
  const total = cartoes.length;
  const atual = fila.length ? estados[fila[0]] : null;

  const responder = (resposta) => {
    if (!atual) return;
    const novo = revisar(atual, resposta);
    setEstados((e) => ({ ...e, [atual.id]: { ...atual, ...novo } }));
    setFila((f) => (resposta === 'errei' ? [...f.slice(1), f[0]] : f.slice(1)));
    if (resposta !== 'errei') setFeitos((n) => n + 1);
    setVirado(false);
    updateDoc(doc(db, COL.flashcards, atual.id), novo).catch(() => toast({ title: 'Não foi possível salvar a revisão', tone: 'error' }));
  };

  // Teclado: espaço vira o cartão, 1 a 4 respondem
  useEffect(() => {
    const aoTeclar = (e) => {
      if (e.target.closest('input, textarea, select')) return;
      // Espaço/Enter num botão focado (Encerrar, respostas) mantém o clique normal do botão
      const noBotao = e.target.closest('button, a') && !e.target.closest('[data-cartao]');
      if ((e.key === ' ' || e.key === 'Enter') && !noBotao) {
        e.preventDefault();
        setVirado(true);
      } else if (virado && ['1', '2', '3', '4'].includes(e.key)) {
        responder(RESPOSTAS[Number(e.key) - 1].valor);
      } else if (e.key === 'Escape') onFechar();
    };
    window.addEventListener('keydown', aoTeclar);
    return () => window.removeEventListener('keydown', aoTeclar);
  });

  const materia = atual ? materiaPorId[atual.materiaId] : null;

  return (
    <div className="mx-auto max-w-2xl">
      <div className="flex items-center justify-between gap-3">
        <button onClick={onFechar} className="-ml-1 flex items-center gap-1.5 rounded-md px-1 py-1 text-sm text-ink-400 transition-colors hover:text-ink-50">
          <ArrowLeft className="h-4 w-4" /> Encerrar revisão
        </button>
        <span className="font-mono text-xs text-ink-400">
          {Math.min(feitos, total)}/{total}
        </span>
      </div>
      <div className="mt-3 h-1 overflow-hidden rounded-full bg-ink-800">
        <div className="h-full rounded-full bg-lime transition-all" style={{ width: `${total ? (feitos / total) * 100 : 0}%` }} />
      </div>

      {atual ? (
        <AnimatePresence mode="wait">
          <motion.div
            key={`${atual.id}-${feitos}-${fila.length}`}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10, transition: { duration: 0.12 } }}
            className="mt-8"
          >
            <button
              type="button"
              data-cartao
              onClick={() => setVirado(true)}
              className="flex min-h-[240px] w-full flex-col rounded-2xl border border-ink-700 bg-ink-900 p-6 text-left sm:p-8"
            >
              {materia && (
                <span className="flex items-center gap-2 text-xs text-ink-400">
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: corHex(materia.cor) }} /> {materia.nome}
                </span>
              )}
              <span className="mt-4 whitespace-pre-wrap text-xl leading-snug text-ink-50 sm:text-2xl">{atual.frente}</span>
              {virado ? (
                <span className="mt-6 whitespace-pre-wrap border-t border-ink-800 pt-6 text-base leading-relaxed text-ink-200">{atual.verso}</span>
              ) : (
                <span className="mt-auto pt-8 text-xs text-ink-500">Toque ou aperte espaço para ver a resposta</span>
              )}
            </button>

            {virado && (
              <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {RESPOSTAS.map((r, i) => (
                  <button
                    key={r.valor}
                    onClick={() => responder(r.valor)}
                    className={cn(
                      'flex flex-col items-center gap-0.5 rounded-xl border px-3 py-3 text-sm transition-colors',
                      r.valor === 'bom' ? 'border-lime/50 text-lime hover:bg-lime/10' : 'border-ink-700 text-ink-100 hover:bg-ink-850',
                    )}
                  >
                    <span className="font-medium">{r.nome}</span>
                    <span className="font-mono text-[11px] text-ink-500">
                      {rotuloIntervalo(revisar(atual, r.valor).intervalo)}
                      <span className="ml-1 hidden sm:inline">· {i + 1}</span>
                    </span>
                  </button>
                ))}
              </div>
            )}
            {virado && (
              <button
                type="button"
                onClick={() =>
                  copiarPedido(pedidoExplicacao({ tema: materia?.nome, frente: atual.frente, verso: atual.verso }), 'Pedido de explicação copiado')
                }
                className="mx-auto mt-4 flex items-center gap-1.5 rounded-md px-2 py-1.5 text-xs text-ink-400 transition-colors hover:text-ink-50"
              >
                <Sparkles className="h-3.5 w-3.5" /> Não entendi: pedir explicação à IA
              </button>
            )}
          </motion.div>
        </AnimatePresence>
      ) : (
        <div className="mt-16 flex flex-col items-center text-center">
          <PartyPopper className="h-8 w-8 text-lime" />
          <p className="mt-4 text-xl font-semibold text-ink-50">Revisão concluída</p>
          <p className="mt-1 text-sm text-ink-400">
            {total} {total === 1 ? 'cartão revisado' : 'cartões revisados'}. Cada um volta no dia certo.
          </p>
          <Button className="mt-6" variant="outline" onClick={onFechar}>
            Voltar
          </Button>
        </div>
      )}
    </div>
  );
}
