import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Bell, BellOff, BellRing, Check, Plus } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/primitives';
import { QuickDelete } from '@/components/ui/quick-delete';
import { useFeedback } from '@/components/ui/feedback';
import { corHex, dataCurta, diasAte } from '@/features/faculdade/lib/constants';
import {
  ativarAvisos,
  avisosAtivos,
  avisosSuportados,
  dataDe,
  desativarAvisos,
  horaDe,
  nomeAntecedencia,
  ordenarLembretes,
  quandoLembrete,
} from '@/features/faculdade/lib/lembretes';

// Estado dos avisos do navegador, atualizado quando muda em qualquer lugar do app
const lerAvisos = () => ({
  suportado: avisosSuportados(),
  permissao: avisosSuportados() ? Notification.permission : 'indisponivel',
  ativo: avisosAtivos(),
});

export function useAvisos() {
  const [estado, setEstado] = useState(lerAvisos);
  useEffect(() => {
    const atualizar = () => setEstado(lerAvisos());
    window.addEventListener('learnhub:avisos', atualizar);
    window.addEventListener('focus', atualizar);
    return () => {
      window.removeEventListener('learnhub:avisos', atualizar);
      window.removeEventListener('focus', atualizar);
    };
  }, []);
  return estado;
}

function CartaoAvisos() {
  const { toast } = useFeedback();
  const { suportado, permissao, ativo } = useAvisos();
  const ativar = async () => {
    const r = await ativarAvisos();
    if (r === 'granted') toast({ title: 'Avisos ativados', description: 'Chegam enquanto o LearnHub estiver aberto.', tone: 'success' });
    else if (r === 'denied')
      toast({ title: 'O navegador bloqueou os avisos', description: 'Libere as notificações nas configurações do site.', tone: 'error' });
  };

  let texto;
  let acao = null;
  if (!suportado) texto = 'Este navegador não mostra avisos.';
  else if (permissao === 'denied') texto = 'Os avisos estão bloqueados no navegador. Libere as notificações nas configurações do site para usar.';
  else if (ativo) {
    texto = 'Ativados. Os avisos chegam enquanto o LearnHub estiver aberto em alguma aba.';
    acao = (
      <Button size="sm" variant="ghost" onClick={desativarAvisos}>
        <BellOff /> Desativar
      </Button>
    );
  } else {
    texto = 'Receba um aviso do navegador nos dias que você escolher em cada lembrete.';
    acao = (
      <Button size="sm" variant="outline" onClick={ativar}>
        <BellRing /> Ativar avisos
      </Button>
    );
  }

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-ink-800 bg-ink-900 p-4 sm:flex-row sm:items-center">
      <Bell className={cn('h-5 w-5 shrink-0', ativo ? 'text-lime' : 'text-ink-500')} />
      <p className="flex-1 text-sm text-ink-300">{texto}</p>
      {acao}
    </div>
  );
}

function Item({ lembrete: l, materia, avaliacao, onAlternar, onEditar, onExcluir }) {
  const dias = diasAte(dataDe(l));
  const atrasado = !l.concluido && dias !== null && dias < 0;
  const perto = !l.concluido && dias !== null && dias >= 0 && dias <= 2;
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
        onClick={() => onAlternar(l)}
        aria-label={l.concluido ? 'Marcar como pendente' : 'Marcar como feito'}
        className={cn(
          "relative mt-0.5 flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full border-2 transition-colors before:absolute before:-inset-2.5 before:content-['']",
          l.concluido ? 'border-lime bg-lime text-ink-950' : 'border-ink-600 hover:border-ink-300',
        )}
      >
        {l.concluido && <Check className="h-3 w-3" strokeWidth={3.5} />}
      </button>
      <button onClick={() => onEditar(l)} className="min-w-0 flex-1 text-left">
        <span className={cn('block text-[15px] leading-snug', l.concluido ? 'text-ink-500 line-through decoration-ink-600' : 'text-ink-50')}>{l.titulo}</span>
        <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-400">
          {materia && (
            <span className="flex min-w-0 items-center gap-1.5">
              <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: corHex(materia.cor) }} />
              <span className="truncate">{materia.nome}</span>
            </span>
          )}
          {avaliacao && <span className="truncate">{avaliacao.titulo}</span>}
          {dataDe(l) && (
            <span>
              {dataCurta(dataDe(l))}
              {horaDe(l) && ` · ${horaDe(l)}`}
            </span>
          )}
          {(l.antecedencias || []).length > 0 && !l.concluido && (
            <span className="flex items-center gap-1 text-ink-500">
              <Bell className="h-3 w-3" /> {(l.antecedencias || []).map(nomeAntecedencia).join(', ')}
            </span>
          )}
        </span>
      </button>
      <div className="flex shrink-0 flex-col items-end gap-1.5">
        {!l.concluido && (
          <span
            className={cn('font-mono text-xs', atrasado ? 'text-ink-50 underline decoration-ink-500 underline-offset-4' : perto ? 'text-lime' : 'text-ink-400')}
          >
            {quandoLembrete(l)}
          </span>
        )}
        <QuickDelete onClick={() => onExcluir(l)} label="Excluir lembrete" />
      </div>
    </motion.li>
  );
}

export function Lembretes({ lembretes, materiaPorId, avaliacaoPorId, onNovo, onEditar, onAlternar, onExcluir }) {
  const [verFeitos, setVerFeitos] = useState(false);
  const ordenados = [...lembretes].sort(ordenarLembretes);
  const pendentes = ordenados.filter((l) => !l.concluido);
  const feitos = ordenados.filter((l) => l.concluido).reverse();
  const item = (l) => (
    <Item
      key={l.id}
      lembrete={l}
      materia={materiaPorId[l.materiaId]}
      avaliacao={avaliacaoPorId[l.avaliacaoId]}
      onAlternar={onAlternar}
      onEditar={onEditar}
      onExcluir={onExcluir}
    />
  );

  return (
    <div className="flex max-w-3xl flex-col gap-8">
      <CartaoAvisos />
      {!lembretes.length ? (
        <EmptyState
          icon={Bell}
          title="Nenhum lembrete"
          description="Crie lembretes para entregas, rematrícula, leituras ou o que precisar, e escolha com quantos dias de antecedência quer ser avisado."
          action={
            <Button onClick={onNovo}>
              <Plus /> Criar o primeiro lembrete
            </Button>
          }
        />
      ) : (
        <div>
          {pendentes.length ? (
            <ul>
              <AnimatePresence initial={false}>{pendentes.map(item)}</AnimatePresence>
            </ul>
          ) : (
            <p className="text-sm text-ink-400">Nenhum lembrete pendente.</p>
          )}
          {feitos.length > 0 && (
            <div className="mt-4">
              <button onClick={() => setVerFeitos((v) => !v)} className="text-xs text-ink-400 transition-colors hover:text-ink-100">
                {verFeitos ? 'Esconder' : 'Mostrar'} concluídos ({feitos.length})
              </button>
              {verFeitos && (
                <ul className="mt-2">
                  <AnimatePresence initial={false}>{feitos.map(item)}</AnimatePresence>
                </ul>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
