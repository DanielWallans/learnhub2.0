import { useEffect, useRef, useState } from 'react';
import { Coffee, Pause, Play, SkipForward, Square, Timer } from 'lucide-react';
import { addDoc, collection, db } from '@/lib/db';
import { COL } from '@/lib/collections';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Field, Input, Select } from '@/components/ui/field';
import { useFeedback } from '@/components/ui/feedback';
import { numeroOuNulo } from '@/features/faculdade/lib/constants';
import { avisar } from '@/features/faculdade/lib/lembretes';

// O cronômetro fica salvo no navegador: dá para trocar de tela ou recarregar sem perder o foco
const CHAVE = 'learnhub:pomodoro';
const CHAVE_TEMPOS = 'learnhub:pomodoro-tempos';
const SUGESTAO = { foco: 25, pausa: 5 };

const ler = (chave, padrao) => {
  try {
    return JSON.parse(localStorage.getItem(chave)) || padrao;
  } catch {
    return padrao;
  }
};
const PARADO = { fase: null, fimEm: 0, duracao: 0, inicio: '', materiaId: '', pausadoRestante: null };

const mmss = (ms) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
};

export function Pomodoro({ materias, uid }) {
  const { toast } = useFeedback();
  const [p, setPState] = useState(() => ({ ...PARADO, ...ler(CHAVE, {}) }));
  const [tempos, setTemposState] = useState(() => ler(CHAVE_TEMPOS, { foco: '', pausa: '' }));
  const [agora, setAgora] = useState(Date.now());
  const processado = useRef('');

  const salvar = (chave, valor) => {
    try {
      localStorage.setItem(chave, JSON.stringify(valor));
    } catch {
      // Navegação privada ou armazenamento cheio: o cronômetro segue só nesta tela
    }
  };
  const setP = (novo) => {
    setPState(novo);
    salvar(CHAVE, novo);
  };
  const setTempos = (novo) => {
    setTemposState(novo);
    salvar(CHAVE_TEMPOS, novo);
  };
  // Campo vazio usa a sugestão mostrada no próprio campo
  const minFoco = numeroOuNulo(tempos.foco) || SUGESTAO.foco;
  const minPausa = numeroOuNulo(tempos.pausa) || SUGESTAO.pausa;

  const rodando = p.fase && p.pausadoRestante === null;
  const restante = !p.fase ? minFoco * 60000 : (p.pausadoRestante ?? p.fimEm - agora);
  const nomeMateria = (id) => materias.find((m) => m.id === id)?.nome;

  useEffect(() => {
    if (!rodando) return undefined;
    const id = setInterval(() => setAgora(Date.now()), 1000);
    return () => clearInterval(id);
  }, [rodando]);

  // Tempo restante no título da aba: dá para acompanhar de outra aba, mesmo sem avisos ativos
  useEffect(() => {
    if (!p.fase) return undefined;
    const original = document.title;
    document.title = `${mmss(restante)} · ${p.fase === 'pausa' ? 'Pausa' : 'Foco'}`;
    return () => {
      document.title = original;
    };
  }, [p.fase, restante]);

  const registrar = async (minutos, estado) => {
    if (minutos < 1) return;
    try {
      await addDoc(collection(db, COL.sessoesEstudo), {
        materiaId: estado.materiaId || '',
        inicio: estado.inicio,
        minutos: Math.round(minutos),
        userId: uid,
        createdAt: Date.now(),
      });
      const nome = nomeMateria(estado.materiaId);
      toast({ title: 'Sessão registrada', description: `${Math.round(minutos)} min${nome ? ` de ${nome}` : ''}`, tone: 'success' });
    } catch {
      toast({ title: 'Não foi possível registrar a sessão', tone: 'error' });
    }
  };

  // Fim de uma fase (também quando o tempo acabou com a tela fechada)
  useEffect(() => {
    if (!rodando || agora < p.fimEm) return;
    const chave = `${p.inicio}|${p.fase}`;
    if (processado.current === chave) return;
    processado.current = chave;
    if (p.fase === 'foco') {
      registrar(p.duracao / 60000, p);
      avisar('Foco concluído', `Hora de uma pausa de ${minPausa} min.`, 'pomodoro');
      setP({ ...p, fase: 'pausa', fimEm: Date.now() + minPausa * 60000, duracao: minPausa * 60000 });
    } else {
      avisar('Pausa encerrada', 'Pronto para mais um foco?', 'pomodoro');
      setP({ ...PARADO, materiaId: p.materiaId });
    }
  }); // eslint-disable-line react-hooks/exhaustive-deps

  const iniciar = () => {
    const agoraMs = Date.now();
    setAgora(agoraMs);
    setP({ ...p, fase: 'foco', fimEm: agoraMs + minFoco * 60000, duracao: minFoco * 60000, inicio: new Date(agoraMs).toISOString(), pausadoRestante: null });
  };
  const pausar = () => setP({ ...p, pausadoRestante: Math.max(0, p.fimEm - Date.now()) });
  const continuar = () => {
    const agoraMs = Date.now();
    setAgora(agoraMs);
    setP({ ...p, fimEm: agoraMs + p.pausadoRestante, pausadoRestante: null });
  };
  const encerrar = () => {
    if (p.fase === 'foco') {
      const resta = p.pausadoRestante ?? Math.max(0, p.fimEm - Date.now());
      registrar((p.duracao - resta) / 60000, p);
    }
    setP({ ...PARADO, materiaId: p.materiaId });
  };

  const total = p.fase ? p.duracao : minFoco * 60000;
  const fracao = total ? Math.min(1, Math.max(0, 1 - restante / total)) : 0;
  const R = 88;
  const C = 2 * Math.PI * R;

  return (
    <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-start sm:gap-10">
      <div className="relative h-52 w-52 shrink-0">
        <svg viewBox="0 0 200 200" className="h-full w-full -rotate-90">
          <circle cx="100" cy="100" r={R} fill="none" strokeWidth="6" className="stroke-ink-800" />
          <circle
            cx="100"
            cy="100"
            r={R}
            fill="none"
            strokeWidth="6"
            strokeLinecap="round"
            strokeDasharray={C}
            strokeDashoffset={C * (1 - fracao)}
            className={cn('transition-[stroke-dashoffset] duration-1000 ease-linear', p.fase === 'pausa' ? 'stroke-ink-300' : 'stroke-lime')}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="flex items-center gap-1.5 text-xs text-ink-400">
            {p.fase === 'pausa' ? <Coffee className="h-3.5 w-3.5" /> : <Timer className="h-3.5 w-3.5" />}
            {p.fase === 'pausa' ? 'Pausa' : p.fase === 'foco' ? 'Foco' : 'Pronto'}
            {p.pausadoRestante !== null && p.fase && ' · pausado'}
          </span>
          <span className="mt-1 font-mono text-4xl tracking-tight text-ink-50 tabular-nums">{mmss(restante)}</span>
          {p.fase && nomeMateria(p.materiaId) && <span className="mt-1 max-w-[140px] truncate text-xs text-ink-500">{nomeMateria(p.materiaId)}</span>}
        </div>
      </div>

      <div className="flex w-full flex-col gap-4">
        <Field label="Matéria" hint="Opcional">
          <Select value={p.materiaId} onChange={(e) => setP({ ...p, materiaId: e.target.value })} disabled={p.fase === 'foco'}>
            <option value="">Sem matéria</option>
            {materias.map((m) => (
              <option key={m.id} value={m.id}>
                {m.nome}
              </option>
            ))}
          </Select>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Foco (min)">
            <Input
              type="number"
              min="1"
              inputMode="numeric"
              placeholder={String(SUGESTAO.foco)}
              value={tempos.foco}
              onChange={(e) => setTempos({ ...tempos, foco: e.target.value })}
              disabled={!!p.fase}
            />
          </Field>
          <Field label="Pausa (min)">
            <Input
              type="number"
              min="1"
              inputMode="numeric"
              placeholder={String(SUGESTAO.pausa)}
              value={tempos.pausa}
              onChange={(e) => setTempos({ ...tempos, pausa: e.target.value })}
              disabled={!!p.fase}
            />
          </Field>
        </div>
        <div className="flex flex-wrap gap-2">
          {!p.fase && (
            <Button onClick={iniciar}>
              <Play /> Começar foco
            </Button>
          )}
          {p.fase && rodando && (
            <Button variant="outline" onClick={pausar}>
              <Pause /> Pausar
            </Button>
          )}
          {p.fase && !rodando && (
            <Button onClick={continuar}>
              <Play /> Continuar
            </Button>
          )}
          {p.fase === 'foco' && (
            <Button variant="ghost" onClick={encerrar}>
              <Square /> Encerrar e registrar
            </Button>
          )}
          {p.fase === 'pausa' && (
            <Button variant="ghost" onClick={encerrar}>
              <SkipForward /> Pular pausa
            </Button>
          )}
        </div>
        <p className="text-xs text-ink-500">Cada foco concluído vira uma sessão de estudo. Encerrar antes do fim registra o tempo que passou.</p>
      </div>
    </div>
  );
}
