import { useState } from 'react';
import { ArrowDown, ArrowUp, Check, ClipboardPaste, ExternalLink, HelpCircle, ListChecks, MessageSquareText, Plus, Sparkles, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input, Textarea } from '@/components/ui/field';
import { Section } from '@/components/ui/primitives';
import { useFeedback } from '@/components/ui/feedback';
import { etapasDoTexto, novaEtapa, progressoEtapas } from '@/features/faculdade/lib/constants';
import { PlanoIADialog, useCopiarPedido } from '@/features/faculdade/components/IA';
import { pedidoQuiz } from '@/features/faculdade/lib/ia';

// Diário da etapa: link da conversa com a IA (ou aula/vídeo) e o que você aprendeu. Salva ao sair do campo.
function DiarioEtapa({ etapa, onSalvar }) {
  const [link, setLink] = useState(etapa.link || '');
  const [resumo, setResumo] = useState(etapa.resumo || '');
  const salvarSeMudou = () => {
    const l = link.trim();
    const r = resumo.trim();
    if (l !== (etapa.link || '') || r !== (etapa.resumo || '')) onSalvar({ link: l, resumo: r });
  };
  const linkValido = /^https?:\/\//i.test(link.trim());
  return (
    <div className="mb-3 ml-8 flex flex-col gap-2 rounded-xl border border-ink-800 p-3">
      <div className="flex gap-2">
        <Input
          type="url"
          value={link}
          onChange={(ev) => setLink(ev.target.value)}
          onBlur={salvarSeMudou}
          placeholder="Link da conversa com a IA, aula ou vídeo"
          aria-label="Link da etapa"
        />
        {linkValido && (
          <a
            href={link.trim()}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Abrir link"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-ink-700 text-ink-300 hover:text-ink-50"
          >
            <ExternalLink className="h-4 w-4" />
          </a>
        )}
      </div>
      <Textarea
        rows={3}
        value={resumo}
        onChange={(ev) => setResumo(ev.target.value)}
        onBlur={salvarSeMudou}
        placeholder="O que você aprendeu nesta etapa (pode colar o resumo que a IA fez)"
        aria-label="Resumo da etapa"
      />
      <p className="text-xs text-ink-500">Salva sozinho quando você sai do campo.</p>
    </div>
  );
}

// Lista de etapas (aulas, módulos, capítulos, tópicos) com progresso.
// Dá para colar um plano inteiro, por exemplo um cronograma montado com uma IA: cada linha vira uma etapa.
export function Etapas({ materia, onSalvar }) {
  const { toast } = useFeedback();
  const etapas = materia.etapas || [];
  const [nova, setNova] = useState('');
  const [colando, setColando] = useState(false);
  const [texto, setTexto] = useState('');
  const { total, feitas, fracao } = progressoEtapas(materia);
  const [planoIA, setPlanoIA] = useState(false);
  const [aberta, setAberta] = useState(null); // etapa com o diário aberto
  const copiarPedido = useCopiarPedido();
  const concluidas = etapas.filter((e) => e.feita).map((e) => e.titulo);
  const atualizar = (id, campos) => salvar(etapas.map((e) => (e.id === id ? { ...e, ...campos } : e)));
  const importarPlano = (linhas) => {
    salvar([...etapas, ...linhas.map(novaEtapa)]);
    toast({ title: `${linhas.length} ${linhas.length === 1 ? 'etapa adicionada' : 'etapas adicionadas'}`, tone: 'success' });
  };

  const salvar = (lista) => onSalvar(materia, lista);
  const adicionar = (e) => {
    e.preventDefault();
    const titulo = nova.trim();
    if (!titulo) return;
    salvar([...etapas, novaEtapa(titulo)]);
    setNova('');
  };
  const colar = () => {
    const linhas = etapasDoTexto(texto);
    if (!linhas.length) return;
    salvar([...etapas, ...linhas.map(novaEtapa)]);
    toast({ title: `${linhas.length} ${linhas.length === 1 ? 'etapa adicionada' : 'etapas adicionadas'}`, tone: 'success' });
    setTexto('');
    setColando(false);
  };
  const alternar = (id) => salvar(etapas.map((e) => (e.id === id ? { ...e, feita: !e.feita } : e)));
  const mover = (i, d) => {
    const j = i + d;
    if (j < 0 || j >= etapas.length) return;
    const lista = [...etapas];
    [lista[i], lista[j]] = [lista[j], lista[i]];
    salvar(lista);
  };
  const excluir = (etapa) => {
    const antes = etapas;
    salvar(etapas.filter((e) => e.id !== etapa.id));
    toast({ title: 'Etapa excluída', description: etapa.titulo, action: { label: 'Desfazer', onClick: () => salvar(antes) } });
  };

  return (
    <Section
      title="Etapas"
      icon={ListChecks}
      description={total ? `${feitas} de ${total} concluídas` : 'Aulas, módulos, capítulos ou tópicos do seu plano.'}
      action={
        <div className="flex flex-wrap justify-end gap-2">
          <Button size="sm" variant="outline" onClick={() => setPlanoIA(true)}>
            <Sparkles /> Plano com IA
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setColando((v) => !v)}>
            <ClipboardPaste /> Colar plano
          </Button>
          {concluidas.length > 0 && (
            <Button size="sm" variant="ghost" onClick={() => copiarPedido(pedidoQuiz({ tema: materia.nome, etapas: concluidas }), 'Pedido de quiz copiado')}>
              <HelpCircle /> Quiz com IA
            </Button>
          )}
        </div>
      }
    >
      <PlanoIADialog open={planoIA} onClose={() => setPlanoIA(false)} materia={materia} onImportar={importarPlano} />
      {total > 0 && (
        <div className="mb-4 h-1.5 overflow-hidden rounded-full bg-ink-800">
          <div className="h-full rounded-full bg-lime transition-all" style={{ width: `${fracao * 100}%` }} />
        </div>
      )}

      {colando && (
        <div className="mb-4 flex flex-col gap-2 rounded-xl border border-ink-800 p-3">
          <Textarea
            rows={6}
            autoFocus
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            placeholder={'Uma etapa por linha. Ex.:\n1. Variáveis e tipos\n2. Condicionais\n3. Laços'}
            aria-label="Plano de estudo"
          />
          <p className="text-xs text-ink-500">
            Marcadores como "-", "1." e "[ ]" são removidos. Serve para colar um plano feito com uma IA ou o sumário de um curso.
          </p>
          <div className="flex gap-2">
            <Button size="sm" onClick={colar} disabled={!etapasDoTexto(texto).length}>
              Adicionar {etapasDoTexto(texto).length || ''} etapas
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setColando(false)}>
              Cancelar
            </Button>
          </div>
        </div>
      )}

      {total > 0 ? (
        <ul className="flex flex-col">
          {etapas.map((e, i) => (
            <li key={e.id} className="border-b border-ink-800/70 last:border-0">
              <div className="group flex items-center gap-3 py-2.5">
                <button
                  type="button"
                  onClick={() => alternar(e.id)}
                  aria-pressed={!!e.feita}
                  aria-label={e.feita ? 'Marcar como não concluída' : 'Marcar como concluída'}
                  className={cn(
                    'flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors [@media(pointer:coarse)]:h-6 [@media(pointer:coarse)]:w-6',
                    e.feita ? 'border-lime bg-lime text-ink-950' : 'border-ink-600 hover:border-ink-300',
                  )}
                >
                  {e.feita && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
                </button>
                <button
                  type="button"
                  onClick={() => setAberta(aberta === e.id ? null : e.id)}
                  aria-expanded={aberta === e.id}
                  className={cn('flex min-w-0 flex-1 items-center gap-2 text-left text-sm', e.feita ? 'text-ink-500' : 'text-ink-100')}
                >
                  <span className={cn('min-w-0 break-words', e.feita && 'line-through')}>{e.titulo}</span>
                  {(e.link || e.resumo) && <MessageSquareText className="h-3.5 w-3.5 shrink-0 text-ink-500" aria-label="Tem conversa ou resumo" />}
                </button>
                <span className="flex shrink-0 items-center opacity-100 sm:opacity-0 sm:transition-opacity sm:group-hover:opacity-100 sm:focus-within:opacity-100">
                  <button
                    type="button"
                    onClick={() => mover(i, -1)}
                    disabled={i === 0}
                    aria-label="Subir"
                    className="rounded p-1.5 text-ink-500 hover:text-ink-50 disabled:opacity-30"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => mover(i, 1)}
                    disabled={i === etapas.length - 1}
                    aria-label="Descer"
                    className="rounded p-1.5 text-ink-500 hover:text-ink-50 disabled:opacity-30"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button type="button" onClick={() => excluir(e)} aria-label="Excluir etapa" className="rounded p-1.5 text-ink-500 hover:text-ink-50">
                    <X className="h-3.5 w-3.5" />
                  </button>
                </span>
              </div>
              {aberta === e.id && <DiarioEtapa etapa={e} onSalvar={(campos) => atualizar(e.id, campos)} />}
            </li>
          ))}
        </ul>
      ) : (
        !colando && <p className="text-sm text-ink-400">Nenhuma etapa ainda. Adicione uma por uma ou cole o plano inteiro.</p>
      )}

      <form onSubmit={adicionar} className="mt-3 flex gap-2">
        <Input value={nova} onChange={(e) => setNova(e.target.value)} placeholder="Nova etapa" aria-label="Nova etapa" />
        <Button type="submit" variant="outline" size="icon" aria-label="Adicionar etapa" disabled={!nova.trim()}>
          <Plus />
        </Button>
      </form>
    </Section>
  );
}
