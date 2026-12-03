import { useState } from 'react';
import { Check, Copy, ExternalLink, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Field, Input, Select, Textarea, TextField } from '@/components/ui/field';
import { useFeedback } from '@/components/ui/feedback';
import { dataCurta, etapasDoTexto, numeroOuNulo } from '@/features/faculdade/lib/constants';
import { IAS, NIVEIS, cartoesDoTexto, copiar, pedidoFlashcards, pedidoPlano } from '@/features/faculdade/lib/ia';

// Botão que copia um pedido pronto e avisa
export function useCopiarPedido() {
  const { toast } = useFeedback();
  return async (texto, titulo = 'Pedido copiado') => {
    const ok = await copiar(texto);
    toast(
      ok
        ? { title: titulo, description: 'Cole na IA que você usa.', tone: 'success' }
        : { title: 'Não foi possível copiar', description: 'Selecione o texto e copie manualmente.', tone: 'error' },
    );
    return ok;
  };
}

function Passo({ n, titulo, children }) {
  return (
    <div className="flex gap-3">
      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-ink-700 font-mono text-xs text-ink-300">{n}</span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-ink-50">{titulo}</p>
        <div className="mt-2">{children}</div>
      </div>
    </div>
  );
}

// Mostra o pedido (dá para ajustar antes de copiar), botão Copiar e atalhos para as IAs
function Pedido({ texto, onTexto }) {
  const copiarPedido = useCopiarPedido();
  const [copiado, setCopiado] = useState(false);
  return (
    <div className="flex flex-col gap-2">
      <Textarea rows={7} value={texto} onChange={(e) => onTexto(e.target.value)} aria-label="Pedido para a IA" className="font-mono text-xs" />
      <div className="flex flex-wrap items-center gap-2">
        <Button
          size="sm"
          onClick={async () => {
            if (await copiarPedido(texto)) setCopiado(true);
          }}
        >
          {copiado ? <Check /> : <Copy />} {copiado ? 'Copiado' : 'Copiar pedido'}
        </Button>
        <span className="text-xs text-ink-500">e cole em</span>
        {IAS.map((ia) => (
          <a
            key={ia.nome}
            href={ia.url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1 rounded-md px-1.5 py-1 text-xs text-ink-200 underline decoration-ink-600 underline-offset-4 hover:decoration-ink-200"
          >
            {ia.nome} <ExternalLink className="h-3 w-3" />
          </a>
        ))}
        <span className="text-xs text-ink-500">ou outra IA.</span>
      </div>
    </div>
  );
}

/* ---------- 1. Plano de estudo com IA ---------- */

export function PlanoIADialog({ open, onClose, materia, onImportar }) {
  const feitas = (materia.etapas || []).filter((e) => e.feita).map((e) => e.titulo);
  const [dados, setDados] = useState({ nivel: '', horas: '', objetivo: '' });
  const [editado, setEditado] = useState(null); // pedido ajustado à mão
  const [resposta, setResposta] = useState('');
  const pedido =
    editado ??
    pedidoPlano({
      tema: materia.nome,
      nivel: dados.nivel,
      horas: numeroOuNulo(dados.horas) ?? numeroOuNulo(materia.metaHorasSemana),
      prazo: materia.prazo ? dataCurta(materia.prazo) : '',
      objetivo: dados.objetivo.trim(),
      jaFeito: feitas,
    });
  const etapas = etapasDoTexto(resposta);
  const set = (campo) => (e) => {
    setEditado(null);
    setDados({ ...dados, [campo]: e.target.value });
  };
  const fechar = () => {
    setResposta('');
    setEditado(null);
    onClose();
  };

  return (
    <Dialog
      open={open}
      onClose={fechar}
      title="Plano de estudo com IA"
      description="O LearnHub monta o pedido, a IA que você usa responde, e a resposta vira etapas aqui."
      size="lg"
      footer={
        <>
          <Button variant="ghost" onClick={fechar}>
            Cancelar
          </Button>
          <Button
            disabled={!etapas.length}
            onClick={() => {
              onImportar(etapas);
              fechar();
            }}
          >
            Adicionar {etapas.length || ''} {etapas.length === 1 ? 'etapa' : 'etapas'}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-6">
        <Passo n={1} titulo="Conte um pouco (tudo opcional)">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Seu nível">
              <Select value={dados.nivel} onChange={set('nivel')}>
                <option value="">Não informar</option>
                {NIVEIS.map((n) => (
                  <option key={n.valor} value={n.valor}>
                    {n.nome}
                  </option>
                ))}
              </Select>
            </Field>
            <TextField
              label="Horas por semana"
              type="number"
              min="0"
              step="0.5"
              inputMode="decimal"
              placeholder={materia.metaHorasSemana ? String(materia.metaHorasSemana) : 'Opcional'}
              value={dados.horas}
              onChange={set('horas')}
            />
            <TextField
              className="sm:col-span-2"
              label="Objetivo"
              placeholder="Ex.: conseguir um estágio, passar na certificação, fazer um app..."
              value={dados.objetivo}
              onChange={set('objetivo')}
            />
          </div>
          {feitas.length > 0 && <p className="mt-2 text-xs text-ink-500">As {feitas.length} etapas já concluídas entram no pedido para a IA não repetir.</p>}
        </Passo>
        <Passo n={2} titulo="Copie o pedido e cole na IA">
          <Pedido texto={pedido} onTexto={setEditado} />
        </Passo>
        <Passo n={3} titulo="Cole aqui a resposta da IA">
          <Textarea
            rows={6}
            value={resposta}
            onChange={(e) => setResposta(e.target.value)}
            placeholder={'1. ...\n2. ...\n3. ...'}
            aria-label="Resposta da IA"
          />
          <p className="mt-2 text-xs text-ink-500">
            {resposta.trim()
              ? `${etapas.length} ${etapas.length === 1 ? 'etapa encontrada' : 'etapas encontradas'}. Cada linha vira uma etapa.`
              : 'Cada linha vira uma etapa.'}
          </p>
        </Passo>
      </div>
    </Dialog>
  );
}

/* ---------- 2. Flashcards com IA a partir de uma anotação ---------- */

export function FlashcardsIADialog({ open, onClose, materia, anotacoes, onImportar }) {
  const comTexto = anotacoes.filter((n) => (n.conteudo || '').trim()).sort((a, b) => (b.data || '').localeCompare(a.data || ''));
  const [notaId, setNotaId] = useState('');
  const [quantidade, setQuantidade] = useState('');
  const [texto, setTexto] = useState(''); // usado quando não há anotação escolhida
  const [editado, setEditado] = useState(null);
  const [resposta, setResposta] = useState('');
  const nota = comTexto.find((n) => n.id === notaId);
  const conteudo = nota ? nota.conteudo : texto;
  const pedido = editado ?? pedidoFlashcards({ tema: materia.nome, titulo: nota?.titulo, conteudo, quantidade: numeroOuNulo(quantidade) });
  const cartoes = cartoesDoTexto(resposta);
  const fechar = () => {
    setResposta('');
    setEditado(null);
    onClose();
  };

  return (
    <Dialog
      open={open}
      onClose={fechar}
      title="Flashcards com IA"
      description="A IA lê suas anotações e devolve perguntas e respostas, que viram cartões de revisão."
      size="lg"
      footer={
        <>
          <Button variant="ghost" onClick={fechar}>
            Cancelar
          </Button>
          <Button
            disabled={!cartoes.length}
            onClick={async () => {
              await onImportar(cartoes);
              fechar();
            }}
          >
            Criar {cartoes.length || ''} {cartoes.length === 1 ? 'cartão' : 'cartões'}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-6">
        <Passo n={1} titulo="Escolha o conteúdo">
          <div className="grid gap-3 sm:grid-cols-[1fr_140px]">
            <Field label="Anotação">
              <Select
                value={notaId}
                onChange={(e) => {
                  setEditado(null);
                  setNotaId(e.target.value);
                }}
              >
                <option value="">{comTexto.length ? 'Colar outro texto' : 'Nenhuma anotação com texto'}</option>
                {comTexto.map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.titulo || 'Sem título'}
                    {n.data ? ` · ${dataCurta(n.data)}` : ''}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Quantos cartões">
              <Input
                type="number"
                min="1"
                inputMode="numeric"
                placeholder="8 a 15"
                value={quantidade}
                onChange={(e) => {
                  setEditado(null);
                  setQuantidade(e.target.value);
                }}
              />
            </Field>
          </div>
          {!nota && (
            <Textarea
              className="mt-3"
              rows={4}
              value={texto}
              onChange={(e) => {
                setEditado(null);
                setTexto(e.target.value);
              }}
              placeholder="Cole aqui o texto, resumo ou conteúdo da aula"
              aria-label="Conteúdo"
            />
          )}
        </Passo>
        <Passo n={2} titulo="Copie o pedido e cole na IA">
          <Pedido texto={pedido} onTexto={setEditado} />
        </Passo>
        <Passo n={3} titulo="Cole aqui a resposta da IA">
          <Textarea
            rows={6}
            value={resposta}
            onChange={(e) => setResposta(e.target.value)}
            placeholder={'pergunta | resposta\npergunta | resposta'}
            aria-label="Resposta da IA"
          />
          {cartoes.length > 0 ? (
            <ul className="mt-3 max-h-48 overflow-y-auto rounded-lg border border-ink-800">
              {cartoes.map((c, i) => (
                <li key={i} className="grid gap-1 border-b border-ink-800/70 px-3 py-2 text-xs last:border-0 sm:grid-cols-2 sm:gap-3">
                  <span className="text-ink-100">{c.frente}</span>
                  <span className="text-ink-400">{c.verso}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-xs text-ink-500">
              {resposta.trim()
                ? 'Nenhum cartão reconhecido. Confira se cada linha tem "pergunta | resposta".'
                : 'Os cartões aparecem aqui antes de serem criados.'}
            </p>
          )}
        </Passo>
      </div>
    </Dialog>
  );
}

export const IconeIA = Sparkles;
