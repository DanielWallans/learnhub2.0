import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Layers, Play, Plus, Sparkles } from 'lucide-react';
import { addDoc, collection, db, deleteDoc, doc, setDoc, updateDoc } from '@/lib/db';
import { COL } from '@/lib/collections';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Field, Textarea } from '@/components/ui/field';
import { EmptyState } from '@/components/ui/primitives';
import { QuickDelete } from '@/components/ui/quick-delete';
import { useFeedback } from '@/components/ui/feedback';
import { Revisao } from '@/features/faculdade/components/Revisao';
import { FlashcardsIADialog } from '@/features/faculdade/components/IA';
import { dataCurta } from '@/features/faculdade/lib/constants';
import { paraRevisar } from '@/features/faculdade/lib/estudo';

const NOVO = { frente: '', verso: '' };

function CamposCartao({ value, onChange, onEnviar, autoFocus }) {
  const aoTeclar = (e) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      onEnviar();
    }
  };
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <Field label="Frente">
        <Textarea
          rows={3}
          placeholder="Pergunta, termo ou conceito"
          value={value.frente}
          onChange={(e) => onChange({ ...value, frente: e.target.value })}
          onKeyDown={aoTeclar}
          autoFocus={autoFocus}
        />
      </Field>
      <Field label="Verso">
        <Textarea rows={3} placeholder="Resposta" value={value.verso} onChange={(e) => onChange({ ...value, verso: e.target.value })} onKeyDown={aoTeclar} />
      </Field>
    </div>
  );
}

// Cartões de uma matéria: criar, editar, excluir e revisar os que estão para hoje
export function Flashcards({ materia, cartoes, anotacoes = [], uid }) {
  const { toast } = useFeedback();
  const [novo, setNovo] = useState(NOVO);
  const [criando, setCriando] = useState(false);
  const [editando, setEditando] = useState(null);
  const [revisando, setRevisando] = useState(null);
  const [gerarIA, setGerarIA] = useState(false);

  // Cartões vindos da resposta da IA (todos novos, entram na revisão de hoje)
  const importarIA = async (lista) => {
    const agora = Date.now();
    try {
      await Promise.all(
        lista.map((c, i) =>
          addDoc(collection(db, COL.flashcards), {
            materiaId: materia.id,
            frente: c.frente,
            verso: c.verso,
            intervalo: 0,
            facilidade: 2.5,
            proximaRevisao: '',
            userId: uid,
            createdAt: agora + i,
          }),
        ),
      );
      toast({ title: `${lista.length} ${lista.length === 1 ? 'cartão criado' : 'cartões criados'}`, tone: 'success' });
    } catch {
      toast({ title: 'Não foi possível criar todos os cartões', tone: 'error' });
    }
  };
  const dialogoIA = <FlashcardsIADialog open={gerarIA} onClose={() => setGerarIA(false)} materia={materia} anotacoes={anotacoes} onImportar={importarIA} />;
  const paraHoje = cartoes.filter((c) => paraRevisar(c));

  const adicionar = async () => {
    const frente = novo.frente.trim();
    const verso = novo.verso.trim();
    if (!frente || !verso) return;
    try {
      await addDoc(collection(db, COL.flashcards), {
        materiaId: materia.id,
        frente,
        verso,
        intervalo: 0,
        facilidade: 2.5,
        proximaRevisao: '',
        userId: uid,
        createdAt: Date.now(),
      });
      setNovo(NOVO);
    } catch {
      toast({ title: 'Não foi possível salvar', tone: 'error' });
    }
  };

  const salvarEdicao = async (e) => {
    e?.preventDefault();
    const frente = editando.frente.trim();
    const verso = editando.verso.trim();
    if (!frente || !verso) return;
    try {
      await updateDoc(doc(db, COL.flashcards, editando.id), { frente, verso });
      setEditando(null);
    } catch {
      toast({ title: 'Não foi possível salvar', tone: 'error' });
    }
  };

  const excluir = async (c) => {
    const { id, ...dados } = c;
    try {
      await deleteDoc(doc(db, COL.flashcards, id));
      toast({ title: 'Cartão excluído', action: { label: 'Desfazer', onClick: () => setDoc(doc(db, COL.flashcards, id), dados) } });
    } catch {
      toast({ title: 'Não foi possível excluir', tone: 'error' });
    }
  };

  if (revisando) {
    return <Revisao cartoes={revisando} materiaPorId={{ [materia.id]: materia }} onFechar={() => setRevisando(null)} />;
  }

  const formNovo = (
    <div className="rounded-xl border border-ink-800 bg-ink-900 p-4">
      <CamposCartao value={novo} onChange={setNovo} onEnviar={adicionar} autoFocus={criando} />
      <div className="mt-3 flex items-center justify-end gap-3">
        <span className="hidden text-xs text-ink-500 sm:inline">Ctrl + Enter adiciona</span>
        {!cartoes.length && (
          <Button size="sm" variant="ghost" onClick={() => setCriando(false)}>
            Cancelar
          </Button>
        )}
        <Button size="sm" onClick={adicionar} disabled={!novo.frente.trim() || !novo.verso.trim()}>
          <Plus /> Adicionar cartão
        </Button>
      </div>
    </div>
  );

  if (!cartoes.length) {
    return criando ? (
      <div className="max-w-3xl">{formNovo}</div>
    ) : (
      <>
        <EmptyState
          icon={Layers}
          title="Nenhum flashcard"
          description="Crie cartões com pergunta e resposta, ou peça para a IA que você usa gerar a partir das suas anotações. A revisão espaçada traz cada um de volta no dia certo."
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Button onClick={() => setCriando(true)}>
                <Plus /> Criar o primeiro cartão
              </Button>
              <Button variant="outline" onClick={() => setGerarIA(true)}>
                <Sparkles /> Gerar com IA
              </Button>
            </div>
          }
        />
        {dialogoIA}
      </>
    );
  }

  return (
    <div className="max-w-3xl">
      <div className="flex flex-col gap-3 rounded-xl border border-ink-800 p-4 sm:flex-row sm:items-center">
        <div className="flex-1">
          <p className="text-sm text-ink-50">
            {paraHoje.length ? `${paraHoje.length} ${paraHoje.length === 1 ? 'cartão' : 'cartões'} para revisar hoje` : 'Nada para revisar hoje'}
          </p>
          <p className="mt-0.5 text-xs text-ink-500">
            {cartoes.length} {cartoes.length === 1 ? 'cartão' : 'cartões'} nesta matéria
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => setGerarIA(true)}>
            <Sparkles /> Gerar com IA
          </Button>
          <Button onClick={() => setRevisando(paraHoje)} disabled={!paraHoje.length}>
            <Play /> Revisar agora
          </Button>
        </div>
      </div>
      {dialogoIA}

      <div className="mt-6">{formNovo}</div>

      <ul className="mt-6">
        <AnimatePresence initial={false}>
          {[...cartoes]
            .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
            .map((c) => (
              <motion.li
                key={c.id}
                layout
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, x: 24, transition: { duration: 0.15 } }}
                className="group relative flex items-start gap-3 border-b border-ink-800/70 py-3.5 last:border-0"
              >
                <button onClick={() => setEditando({ ...c })} className="grid min-w-0 flex-1 gap-1 text-left sm:grid-cols-2 sm:gap-4">
                  <span className="line-clamp-2 text-sm text-ink-50">{c.frente}</span>
                  <span className="line-clamp-2 text-sm text-ink-400">{c.verso}</span>
                </button>
                <div className="flex shrink-0 flex-col items-end gap-1.5">
                  <span className={paraRevisar(c) ? 'font-mono text-xs text-lime' : 'font-mono text-xs text-ink-500'}>
                    {!c.proximaRevisao ? 'novo' : paraRevisar(c) ? 'hoje' : dataCurta(c.proximaRevisao)}
                  </span>
                  <QuickDelete onClick={() => excluir(c)} label="Excluir cartão" />
                </div>
              </motion.li>
            ))}
        </AnimatePresence>
      </ul>

      <Dialog
        open={!!editando}
        onClose={() => setEditando(null)}
        title="Editar cartão"
        size="lg"
        footer={
          <>
            <Button variant="ghost" onClick={() => setEditando(null)}>
              Cancelar
            </Button>
            <Button onClick={salvarEdicao}>Salvar</Button>
          </>
        }
      >
        {editando && <CamposCartao value={editando} onChange={setEditando} onEnviar={salvarEdicao} />}
      </Dialog>
    </div>
  );
}
