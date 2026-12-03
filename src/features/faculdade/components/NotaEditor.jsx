import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowLeft, Bold, Check, CloudOff, FileText, Heading1, Heading2, Highlighter, List, ListOrdered, Loader2, Paperclip, Trash2, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/field';
import { Segmented } from '@/components/ui/primitives';
import { useFeedback } from '@/components/ui/feedback';
import { Leitura } from '@/features/faculdade/components/Leitura';
import { ACEITOS, LIMITE_MB, enviarAnexo, linksDosAnexos, removerDepois } from '@/features/faculdade/lib/anexos';
import { TIPOS_ANOTACAO, alternarMarca, alternarPrefixo, continuarLista, tamanhoArquivo } from '@/features/faculdade/lib/texto';

const FERRAMENTAS = [
  { id: 'h1', nome: 'Título', icone: Heading1, aplicar: (t, i, f) => alternarPrefixo(t, i, f, 'h1') },
  { id: 'h2', nome: 'Subtítulo', icone: Heading2, aplicar: (t, i, f) => alternarPrefixo(t, i, f, 'h2') },
  { id: 'ul', nome: 'Lista', icone: List, aplicar: (t, i, f) => alternarPrefixo(t, i, f, 'ul') },
  { id: 'ol', nome: 'Lista numerada', icone: ListOrdered, aplicar: (t, i, f) => alternarPrefixo(t, i, f, 'ol') },
  { id: 'b', nome: 'Negrito (Ctrl+B)', icone: Bold, aplicar: (t, i, f) => alternarMarca(t, i, f, '**') },
  { id: 'hl', nome: 'Destaque (Ctrl+E)', icone: Highlighter, aplicar: (t, i, f) => alternarMarca(t, i, f, '==') },
];

function StatusSalvo({ status }) {
  if (status === 'erro')
    return (
      <span className="flex items-center gap-1.5 text-xs text-ink-50">
        <CloudOff className="h-3.5 w-3.5" /> Não salvou, tentando de novo
      </span>
    );
  if (status === 'salvo')
    return (
      <span className="flex items-center gap-1.5 text-xs text-ink-500">
        <Check className="h-3.5 w-3.5" /> Salvo
      </span>
    );
  return (
    <span className="flex items-center gap-1.5 text-xs text-ink-500">
      <Loader2 className="h-3.5 w-3.5 animate-spin" /> Salvando
    </span>
  );
}

// Editor de uma anotação: salva sozinho alguns instantes depois de cada mudança
export function NotaEditor({ nota, materia, uid, onSalvar, onVoltar, onExcluir }) {
  const { toast } = useFeedback();
  const [campos, setCampos] = useState(() => ({
    tipo: nota.tipo || 'aula',
    titulo: nota.titulo || '',
    data: nota.data || '',
    conteudo: nota.conteudo || '',
  }));
  const [anexos, setAnexos] = useState(() => nota.anexos || []);
  const [links, setLinks] = useState({});
  const [enviando, setEnviando] = useState(0);
  const [modo, setModo] = useState(() => (nota.conteudo ? 'ler' : 'editar'));
  const [status, setStatus] = useState('salvo');
  const areaRef = useRef(null);
  const arquivoRef = useRef(null);

  /* ---------- Salvamento automático ---------- */
  const pendente = useRef(null);
  const timer = useRef(null);
  const salvarRef = useRef(onSalvar);
  salvarRef.current = onSalvar;

  const salvarAgora = useCallback(async () => {
    clearTimeout(timer.current);
    const patch = pendente.current;
    if (!patch) return;
    pendente.current = null;
    setStatus('salvando');
    try {
      await salvarRef.current(patch);
      setStatus(pendente.current ? 'pendente' : 'salvo');
    } catch {
      pendente.current = { ...patch, ...(pendente.current || {}) };
      setStatus('erro');
      timer.current = setTimeout(() => salvarAgoraRef.current(), 4000);
    }
  }, []);
  const salvarAgoraRef = useRef(salvarAgora);
  salvarAgoraRef.current = salvarAgora;

  const mudar = (patch, imediato = false) => {
    setCampos((c) => ({ ...c, ...patch }));
    pendente.current = { ...(pendente.current || {}), ...patch };
    setStatus('pendente');
    clearTimeout(timer.current);
    timer.current = setTimeout(salvarAgora, imediato ? 0 : 800);
  };

  // Ao sair da tela ou esconder a aba, grava o que faltar
  useEffect(() => {
    const aoEsconder = () => document.visibilityState === 'hidden' && salvarAgoraRef.current();
    document.addEventListener('visibilitychange', aoEsconder);
    return () => {
      document.removeEventListener('visibilitychange', aoEsconder);
      salvarAgoraRef.current();
    };
  }, []);

  /* ---------- Texto ---------- */
  useLayoutEffect(() => {
    const el = areaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.max(el.scrollHeight, 280)}px`;
  }, [campos.conteudo, modo]);

  const aplicar = (fn) => {
    const el = areaRef.current;
    if (!el) return;
    const r = fn(campos.conteudo, el.selectionStart, el.selectionEnd);
    if (!r) return false;
    mudar({ conteudo: r.texto });
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(r.ini, r.fim);
    });
    return true;
  };

  const aoTeclar = (e) => {
    const ctrl = e.ctrlKey || e.metaKey;
    if (ctrl && e.key.toLowerCase() === 'b') {
      e.preventDefault();
      aplicar(FERRAMENTAS[4].aplicar);
    } else if (ctrl && e.key.toLowerCase() === 'e') {
      e.preventDefault();
      aplicar(FERRAMENTAS[5].aplicar);
    } else if (e.key === 'Enter' && !e.shiftKey && !ctrl && !e.nativeEvent.isComposing) {
      const el = areaRef.current;
      if (el.selectionStart !== el.selectionEnd) return;
      if (aplicar((t, i) => continuarLista(t, i))) e.preventDefault();
    }
  };

  /* ---------- Anexos ---------- */
  const caminhos = anexos.map((a) => a.caminho).join('|');
  useEffect(() => {
    const faltam = caminhos ? caminhos.split('|').filter((c) => !links[c]) : [];
    if (!faltam.length) return;
    let vivo = true;
    linksDosAnexos(faltam)
      .then((novos) => vivo && setLinks((l) => ({ ...l, ...novos })))
      .catch((err) => console.error('Erro ao gerar links dos anexos:', err));
    return () => {
      vivo = false;
    };
  }, [caminhos]); // eslint-disable-line react-hooks/exhaustive-deps

  const gravarAnexos = (lista) => {
    setAnexos(lista);
    pendente.current = { ...(pendente.current || {}), anexos: lista };
    salvarAgora();
  };

  const anexar = async (e) => {
    const arquivos = Array.from(e.target.files || []);
    e.target.value = '';
    if (!arquivos.length) return;
    setEnviando((n) => n + arquivos.length);
    const novos = [];
    for (const arq of arquivos) {
      try {
        novos.push(await enviarAnexo(uid, nota.id, arq));
      } catch (err) {
        toast({
          title: 'Não foi possível anexar',
          description: err?.message?.startsWith('"') ? err.message : arq.name,
          tone: 'error',
        });
      } finally {
        setEnviando((n) => n - 1);
      }
    }
    if (novos.length) {
      setAnexos((atual) => {
        const lista = [...atual, ...novos];
        pendente.current = { ...(pendente.current || {}), anexos: lista };
        setTimeout(salvarAgora, 0);
        return lista;
      });
    }
  };

  const tirarAnexo = (a) => {
    const antes = anexos;
    gravarAnexos(anexos.filter((x) => x.caminho !== a.caminho));
    const cancelar = removerDepois([a.caminho]);
    toast({
      title: 'Anexo removido',
      description: a.nome,
      duration: 6000,
      action: {
        label: 'Desfazer',
        onClick: () => {
          cancelar();
          gravarAnexos(antes);
        },
      },
    });
  };

  const imagens = anexos.filter((a) => a.tipo?.startsWith('image/'));
  const outros = anexos.filter((a) => !a.tipo?.startsWith('image/'));

  // Descarta o que estava para salvar: gravar depois recriaria a anotação excluída
  const excluir = () => {
    clearTimeout(timer.current);
    pendente.current = null;
    onExcluir({ ...nota, ...campos, anexos });
  };

  const voltar = async () => {
    await salvarAgora();
    onVoltar({ ...campos, anexos });
  };

  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <button onClick={voltar} className="-ml-1 flex min-w-0 items-center gap-1.5 rounded-md px-1 py-1 text-sm text-ink-400 transition-colors hover:text-ink-50">
          <ArrowLeft className="h-4 w-4 shrink-0" /> <span className="truncate">Caderno de {materia.nome}</span>
        </button>
        <div className="flex shrink-0 items-center gap-3">
          <StatusSalvo status={status} />
          <Button variant="danger" size="icon-sm" onClick={excluir} aria-label="Excluir anotação">
            <Trash2 />
          </Button>
        </div>
      </div>

      <div className="mx-auto mt-6 max-w-3xl">
        <div className="flex flex-wrap items-center gap-3">
          <Segmented
            size="sm"
            layoutId={`tipo-anotacao-${nota.id}`}
            value={campos.tipo}
            onChange={(tipo) => mudar({ tipo }, true)}
            options={TIPOS_ANOTACAO.map((t) => ({ value: t.valor, label: t.nome }))}
          />
          <Input
            type="date"
            aria-label="Data"
            value={campos.data}
            onChange={(e) => mudar({ data: e.target.value }, true)}
            className="h-9 w-auto sm:h-9"
          />
        </div>

        <input
          value={campos.titulo}
          onChange={(e) => mudar({ titulo: e.target.value })}
          placeholder={campos.tipo === 'resumo' ? 'Título do resumo' : 'Assunto da aula'}
          aria-label="Título"
          className="mt-5 w-full bg-transparent text-2xl font-semibold tracking-[-0.03em] text-ink-50 placeholder:text-ink-600 focus:outline-none sm:text-3xl"
        />

        <div className="sticky top-0 z-10 -mx-2 mt-4 flex items-center gap-1 overflow-x-auto border-y border-ink-800 bg-ink-950/95 px-2 py-1.5 backdrop-blur">
          {modo === 'editar' &&
            FERRAMENTAS.map((f) => (
              <button
                key={f.id}
                type="button"
                title={f.nome}
                aria-label={f.nome}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => aplicar(f.aplicar)}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-ink-300 transition-colors hover:bg-ink-850 hover:text-ink-50"
              >
                <f.icone className="h-4 w-4" />
              </button>
            ))}
          <button
            type="button"
            onClick={() => arquivoRef.current?.click()}
            title={`Anexar foto ou PDF (até ${LIMITE_MB} MB)`}
            className="flex h-9 shrink-0 items-center gap-1.5 rounded-md px-2.5 text-xs text-ink-300 transition-colors hover:bg-ink-850 hover:text-ink-50"
          >
            {enviando ? <Loader2 className="h-4 w-4 animate-spin" /> : <Paperclip className="h-4 w-4" />}
            {enviando ? 'Enviando' : 'Anexar'}
          </button>
          <input ref={arquivoRef} type="file" accept={ACEITOS} multiple onChange={anexar} className="hidden" />
          <div className="ml-auto shrink-0 pl-2">
            <Segmented
              size="sm"
              layoutId={`modo-anotacao-${nota.id}`}
              value={modo}
              onChange={setModo}
              options={[
                { value: 'editar', label: 'Escrever' },
                { value: 'ler', label: 'Ler' },
              ]}
            />
          </div>
        </div>

        <div className="mt-5">
          {modo === 'editar' ? (
            <>
              <textarea
                ref={areaRef}
                value={campos.conteudo}
                onChange={(e) => mudar({ conteudo: e.target.value })}
                onKeyDown={aoTeclar}
                placeholder={'Escreva aqui.\n\n# Título   ## Subtítulo   - lista   1. lista numerada\n**negrito**   ==destaque=='}
                aria-label="Conteúdo"
                className="block w-full resize-none bg-transparent font-sans text-[15px] leading-relaxed text-ink-100 placeholder:text-ink-600 focus:outline-none"
              />
            </>
          ) : (
            <button type="button" onClick={() => setModo('editar')} className="block w-full cursor-text text-left" title="Clique para editar">
              <Leitura texto={campos.conteudo} />
            </button>
          )}
        </div>

        {(anexos.length > 0 || enviando > 0) && (
          <section className="mt-10 border-t border-ink-800 pt-6">
            <h3 className="flex items-center gap-2 text-sm font-medium text-ink-200">
              <Paperclip className="h-4 w-4 text-ink-500" /> Anexos <span className="font-mono text-xs text-ink-500">{anexos.length}</span>
            </h3>
            {imagens.length > 0 && (
              <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
                {imagens.map((a) => (
                  <div key={a.caminho} className="group relative aspect-[4/3] overflow-hidden rounded-lg border border-ink-800 bg-ink-900">
                    {links[a.caminho] ? (
                      <a href={links[a.caminho]} target="_blank" rel="noreferrer" title={a.nome}>
                        <img src={links[a.caminho]} alt={a.nome} className="h-full w-full object-cover" loading="lazy" />
                      </a>
                    ) : (
                      <div className="flex h-full items-center justify-center">
                        <Loader2 className="h-4 w-4 animate-spin text-ink-500" />
                      </div>
                    )}
                    <button
                      onClick={() => tirarAnexo(a)}
                      aria-label={`Remover ${a.nome}`}
                      className="absolute right-1.5 top-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-ink-950/80 text-ink-200 transition-opacity hover:text-ink-50 [@media(pointer:fine)]:opacity-0 [@media(pointer:fine)]:group-hover:opacity-100"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
            {outros.length > 0 && (
              <ul className="mt-4 flex flex-col gap-2">
                {outros.map((a) => (
                  <li key={a.caminho} className="flex items-center gap-3 rounded-lg border border-ink-800 bg-ink-900 px-3 py-2.5">
                    <FileText className="h-4 w-4 shrink-0 text-ink-400" />
                    {links[a.caminho] ? (
                      <a href={links[a.caminho]} target="_blank" rel="noreferrer" className="min-w-0 flex-1 truncate text-sm text-ink-100 hover:underline">
                        {a.nome}
                      </a>
                    ) : (
                      <span className="min-w-0 flex-1 truncate text-sm text-ink-300">{a.nome}</span>
                    )}
                    <span className="shrink-0 font-mono text-xs text-ink-500">{tamanhoArquivo(a.tamanho)}</span>
                    <button onClick={() => tirarAnexo(a)} aria-label={`Remover ${a.nome}`} className="rounded p-1 text-ink-500 transition-colors hover:text-ink-50">
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {enviando > 0 && (
              <p className={cn('flex items-center gap-2 text-xs text-ink-400', anexos.length ? 'mt-3' : 'mt-4')}>
                <Loader2 className="h-3.5 w-3.5 animate-spin" /> Enviando {enviando} {enviando === 1 ? 'arquivo' : 'arquivos'}
              </p>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
