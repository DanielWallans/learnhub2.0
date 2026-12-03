import { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { BookOpenText, FileText, NotebookPen, Paperclip, Pin, Plus, Search } from 'lucide-react';
import { addDoc, collection, db, deleteDoc, doc, setDoc, updateDoc } from '@/lib/db';
import { COL } from '@/lib/collections';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/field';
import { EmptyState } from '@/components/ui/primitives';
import { QuickDelete } from '@/components/ui/quick-delete';
import { Spinner } from '@/components/ui/spinner';
import { useFeedback } from '@/components/ui/feedback';
import { NotaEditor } from '@/features/faculdade/components/NotaEditor';
import { removerDepois } from '@/features/faculdade/lib/anexos';
import { normalizar, textoPuro, trecho } from '@/features/faculdade/lib/texto';
import { dataCurta, hojeIso } from '@/features/faculdade/lib/constants';

const vazia = (n) => !n.titulo?.trim() && !n.conteudo?.trim() && !(n.anexos || []).length;

// Mais recente primeiro: pela data da aula, depois pela última edição
const porData = (a, b) => (b.data || '').localeCompare(a.data || '') || (b.atualizadoEm || 0) - (a.atualizadoEm || 0);

function Linha({ nota, busca, onAbrir, onExcluir }) {
  const resumo = nota.tipo === 'resumo';
  const Icone = resumo ? BookOpenText : FileText;
  const previa = trecho(nota.conteudo, busca);
  const n = (nota.anexos || []).length;
  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: 24, transition: { duration: 0.15 } }}
      transition={{ type: 'spring', stiffness: 420, damping: 36 }}
      className="group relative flex items-start gap-3 border-b border-ink-800/70 py-3.5 last:border-0"
    >
      <Icone className={`mt-0.5 h-4 w-4 shrink-0 ${resumo ? 'text-lime' : 'text-ink-500'}`} />
      <button onClick={() => onAbrir(nota)} className="min-w-0 flex-1 text-left">
        <span className={`block truncate text-[15px] leading-snug ${nota.titulo ? 'text-ink-50' : 'text-ink-400'}`}>{nota.titulo || 'Sem título'}</span>
        {previa && <span className="mt-1 line-clamp-2 block text-sm text-ink-400">{previa}</span>}
        <span className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-500">
          {nota.data && <span>{dataCurta(nota.data)}</span>}
          {n > 0 && (
            <span className="flex items-center gap-1">
              <Paperclip className="h-3 w-3" /> {n}
            </span>
          )}
        </span>
      </button>
      <QuickDelete onClick={() => onExcluir(nota)} label="Excluir anotação" />
    </motion.li>
  );
}

// Caderno da matéria: resumos fixados no topo e as aulas por data
export function Caderno({ materia, anotacoes, uid, notaId, onAbrirNota }) {
  const { toast } = useFeedback();
  const [busca, setBusca] = useState('');
  const [criando, setCriando] = useState(false);
  const criadaAgora = useRef(null);

  const nova = async (tipo) => {
    setCriando(true);
    try {
      const agora = Date.now();
      const ref = await addDoc(collection(db, COL.anotacoes), {
        materiaId: materia.id,
        tipo,
        titulo: '',
        data: tipo === 'aula' ? hojeIso() : '',
        conteudo: '',
        anexos: [],
        userId: uid,
        createdAt: agora,
        atualizadoEm: agora,
      });
      criadaAgora.current = ref.id;
      onAbrirNota(ref.id);
    } catch {
      toast({ title: 'Não foi possível criar a anotação', tone: 'error' });
    } finally {
      setCriando(false);
    }
  };

  const salvar = (id) => (patch) => updateDoc(doc(db, COL.anotacoes, id), { ...patch, atualizadoEm: Date.now() });

  const excluir = async (nota) => {
    const { id, ...dados } = nota;
    try {
      await deleteDoc(doc(db, COL.anotacoes, id));
      if (notaId === id) onAbrirNota(null);
      const cancelar = removerDepois((nota.anexos || []).map((a) => a.caminho));
      toast({
        title: 'Anotação excluída',
        description: nota.titulo || 'Sem título',
        duration: 6000,
        action: {
          label: 'Desfazer',
          onClick: () => {
            cancelar();
            setDoc(doc(db, COL.anotacoes, id), dados);
          },
        },
      });
    } catch {
      toast({ title: 'Não foi possível excluir', tone: 'error' });
    }
  };

  // Anotação criada e deixada em branco não fica no caderno
  const fechar = (nota) => (atual) => {
    onAbrirNota(null);
    if (vazia(atual)) deleteDoc(doc(db, COL.anotacoes, nota.id)).catch(() => {});
  };

  if (notaId) {
    const nota = anotacoes.find((n) => n.id === notaId);
    if (!nota) {
      return criadaAgora.current === notaId ? (
        <div className="flex items-center gap-3 py-16 text-sm text-ink-400">
          <Spinner className="h-4 w-4" /> Abrindo a anotação...
        </div>
      ) : (
        <EmptyState
          icon={NotebookPen}
          title="Anotação não encontrada"
          description="Ela pode ter sido excluída."
          action={
            <Button variant="outline" onClick={() => onAbrirNota(null)}>
              Voltar ao caderno
            </Button>
          }
        />
      );
    }
    return (
      <NotaEditor
        key={nota.id}
        nota={nota}
        materia={materia}
        uid={uid}
        onSalvar={salvar(nota.id)}
        onVoltar={fechar(nota)}
        onExcluir={excluir}
      />
    );
  }

  const q = normalizar(busca.trim());
  const filtradas = q ? anotacoes.filter((n) => normalizar(`${n.titulo} ${textoPuro(n.conteudo)}`).includes(q)) : anotacoes;
  const resumos = filtradas.filter((n) => n.tipo === 'resumo').sort((a, b) => (b.atualizadoEm || 0) - (a.atualizadoEm || 0));
  const aulas = filtradas.filter((n) => n.tipo !== 'resumo').sort(porData);

  const botoes = (
    <div className="flex flex-wrap gap-2">
      <Button size="sm" onClick={() => nova('aula')} disabled={criando}>
        <Plus /> Anotar aula
      </Button>
      <Button size="sm" variant="outline" onClick={() => nova('resumo')} disabled={criando}>
        <BookOpenText /> Novo resumo
      </Button>
    </div>
  );

  if (!anotacoes.length) {
    return (
      <EmptyState
        icon={NotebookPen}
        title="O caderno está vazio"
        description="Anote cada aula com a data, guarde fotos do quadro e PDFs, e escreva resumos para revisar antes das provas."
        action={botoes}
      />
    );
  }

  const linha = (n) => <Linha key={n.id} nota={n} busca={q ? busca.trim() : ''} onAbrir={(x) => onAbrirNota(x.id)} onExcluir={excluir} />;

  return (
    <div className="max-w-3xl">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        {botoes}
        {anotacoes.length > 3 && (
          <div className="sm:w-64">
            <Input icon={Search} value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar no caderno" aria-label="Buscar no caderno" className="h-9 sm:h-9" />
          </div>
        )}
      </div>

      {!filtradas.length && <p className="mt-8 text-sm text-ink-400">Nada encontrado para "{busca.trim()}".</p>}

      {resumos.length > 0 && (
        <section className="mt-8">
          <h3 className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-ink-400">
            <Pin className="h-3.5 w-3.5" /> Resumos
          </h3>
          <ul className="mt-1">
            <AnimatePresence initial={false}>{resumos.map(linha)}</AnimatePresence>
          </ul>
        </section>
      )}

      {aulas.length > 0 && (
        <section className="mt-8">
          <h3 className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-ink-400">
            <FileText className="h-3.5 w-3.5" /> Aulas
          </h3>
          <ul className="mt-1">
            <AnimatePresence initial={false}>{aulas.map(linha)}</AnimatePresence>
          </ul>
        </section>
      )}
    </div>
  );
}
