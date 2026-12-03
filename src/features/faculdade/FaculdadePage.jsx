import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AnimatePresence, LayoutGroup } from 'motion/react';
import { AlertCircle, Bell, BookMarked, CalendarClock, CalendarRange, GraduationCap, LayoutGrid, Plus, Sigma, Timer } from 'lucide-react';
import { addDoc, collection, deleteDoc, doc, setDoc, updateDoc } from '@/lib/db';
import { db } from '@/lib/db';
import { COL } from '@/lib/collections';
import { cn } from '@/lib/utils';
import { useStudent } from '@/context/StudentContext';
import { ModuleFrame } from '@/components/layout/ModuleFrame';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Field, Input, Select, TextField } from '@/components/ui/field';
import { EmptyState, Segmented, StatRow } from '@/components/ui/primitives';
import { Spinner } from '@/components/ui/spinner';
import { useFeedback } from '@/components/ui/feedback';
import { MateriaCard } from '@/features/faculdade/components/MateriaCard';
import { MateriaForm } from '@/features/faculdade/components/MateriaForm';
import { MateriaDetail } from '@/features/faculdade/components/MateriaDetail';
import { AvaliacaoForm } from '@/features/faculdade/components/AvaliacaoForm';
import { AvaliacaoItem } from '@/features/faculdade/components/AvaliacaoItem';
import { Grade } from '@/features/faculdade/components/Grade';
import { useColecao } from '@/features/faculdade/lib/useColecao';
import {
  AVALIACAO_VAZIA,
  FALTA_VAZIA,
  MATERIA_VAZIA,
  STATUS_AVALIACAO,
  TIPOS_MATERIA,
  aulasDaSemana,
  contagemRegressiva,
  ehLivre,
  diasAte,
  hojeIso,
  horarioValido,
  numeroOuNulo,
  ordenarAvaliacoes,
  semestresDe,
} from '@/features/faculdade/lib/constants';
import { removerDepois } from '@/features/faculdade/lib/anexos';
import { minutosNaSemana } from '@/features/faculdade/lib/estudo';
import { calcularMedia, erroDaFormula, fmt, resumoFaltas } from '@/features/faculdade/lib/notas';
import { Boletim } from '@/features/faculdade/components/Boletim';
import { Lembretes } from '@/features/faculdade/components/Lembretes';
import { LembreteForm } from '@/features/faculdade/components/LembreteForm';
import { Estudo } from '@/features/faculdade/components/Estudo';
import { LEMBRETE_VAZIO, dataDe, horaDe, juntarDataHora, lembreteNosProximos, quandoLembrete } from '@/features/faculdade/lib/lembretes';
import FaculdadeImg from '@/assets/modules/faculdade.jpg';

const ABAS = [
  { value: 'materias', label: 'Matérias', icon: BookMarked },
  { value: 'grade', label: 'Grade', icon: LayoutGrid },
  { value: 'avaliacoes', label: 'Avaliações', icon: CalendarClock },
  { value: 'boletim', label: 'Boletim', icon: Sigma },
  { value: 'lembretes', label: 'Lembretes', icon: Bell },
  { value: 'estudo', label: 'Estudo', icon: Timer },
];

// Relógio que avança a cada minuto (destaque da aula atual e contagens)
function useAgora() {
  const [agora, setAgora] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setAgora(new Date()), 60000);
    return () => clearInterval(id);
  }, []);
  return agora;
}

export default function FaculdadePage() {
  const { user } = useStudent();
  const { toast, confirm } = useFeedback();
  const agora = useAgora();
  const materiasCol = useColecao(COL.materias, user?.uid);
  const avaliacoesCol = useColecao(COL.avaliacoes, user?.uid);
  const anotacoesCol = useColecao(COL.anotacoes, user?.uid);
  const faltasCol = useColecao(COL.faltas, user?.uid);
  const lembretesCol = useColecao(COL.lembretes, user?.uid);
  const flashcardsCol = useColecao(COL.flashcards, user?.uid);
  const sessoesCol = useColecao(COL.sessoesEstudo, user?.uid);
  const anotacoes = anotacoesCol.itens;
  const faltas = faltasCol.itens;
  const lembretes = lembretesCol.itens;
  const flashcards = flashcardsCol.itens;
  const sessoes = sessoesCol.itens;
  const materias = materiasCol.itens;
  const avaliacoes = avaliacoesCol.itens;
  const colecoes = [materiasCol, avaliacoesCol, anotacoesCol, faltasCol, lembretesCol, flashcardsCol, sessoesCol];
  const carregando = colecoes.some((c) => c.carregando);
  const erro = colecoes.find((c) => c.erro)?.erro;
  const [dialogoFalta, setDialogoFalta] = useState(null); // { materia, dados }
  const [dialogoLembrete, setDialogoLembrete] = useState(null); // { modo, dados }

  const [semestre, setSemestre] = useState('todos');
  const [filtroTipo, setFiltroTipo] = useState('todos'); // 'todos' | 'faculdade' | 'livre'
  const [verArquivadas, setVerArquivadas] = useState(false);
  const [filtroMateria, setFiltroMateria] = useState('todas');
  const [filtroStatus, setFiltroStatus] = useState('a_fazer');
  const [dialogoMateria, setDialogoMateria] = useState(null); // { modo, dados, erro }
  const [dialogoAvaliacao, setDialogoAvaliacao] = useState(null);

  // Aba e matéria aberta ficam no endereço (?aba=grade, ?materia=id)
  const [params, setParams] = useSearchParams();
  const aba = ABAS.some((a) => a.value === params.get('aba')) ? params.get('aba') : 'materias';
  const abertaId = params.get('materia');
  const notaId = params.get('nota');
  const secao = notaId ? 'caderno' : ['caderno', 'flashcards'].includes(params.get('secao')) ? params.get('secao') : 'geral';
  const setParam = (chave, valor, replace = false) => {
    const p = new URLSearchParams(params);
    if (valor) p.set(chave, valor);
    else p.delete(chave);
    setParams(p, { replace });
  };
  const abrirNota = (id) => {
    const p = new URLSearchParams(params);
    p.set('secao', 'caderno');
    if (id) p.set('nota', id);
    else p.delete('nota');
    setParams(p);
    window.scrollTo({ top: 0 });
  };
  const mudarSecao = (s) => {
    const p = new URLSearchParams(params);
    p.delete('nota');
    if (s !== 'geral') p.set('secao', s);
    else p.delete('secao');
    setParams(p, { replace: true });
  };

  const materiaPorId = useMemo(() => Object.fromEntries(materias.map((m) => [m.id, m])), [materias]);
  const avaliacaoPorId = useMemo(() => Object.fromEntries(avaliacoes.map((a) => [a.id, a])), [avaliacoes]);
  const lembretesSemana = lembretes.filter((l) => lembreteNosProximos(l, 7));
  const aberta = abertaId ? materiaPorId[abertaId] || null : null;
  const ativas = materias.filter((m) => !m.arquivada);
  const semestres = semestresDe(materias);
  const aulas = useMemo(() => aulasDaSemana(materias), [materias]);
  const aulasHoje = aulas.filter((a) => a.diaSemana === agora.getDay());
  const pendentes = avaliacoes.filter((a) => a.status === 'a_fazer');
  const proximos7 = pendentes.filter((a) => {
    const d = diasAte(a.data);
    return d !== null && d >= 0 && d <= 7;
  });
  const proximaAvaliacao = [...pendentes].filter((a) => a.data && diasAte(a.data) >= 0).sort(ordenarAvaliacoes)[0];

  const materiasVisiveis = materias
    .filter((m) => (verArquivadas ? true : !m.arquivada))
    .filter((m) => semestre === 'todos' || ehLivre(m) || (m.semestre || '').trim() === semestre)
    .filter((m) => filtroTipo === 'todos' || (filtroTipo === 'livre') === ehLivre(m))
    .sort((a, b) => (a.arquivada ? 1 : 0) - (b.arquivada ? 1 : 0) || a.nome.localeCompare(b.nome, 'pt-BR'));
  // Boletim e CR só fazem sentido para a faculdade
  const materiasBoletim = materiasVisiveis.filter((m) => !ehLivre(m));
  const temLivre = materias.some(ehLivre);

  const proximaDe = (materiaId) => pendentes.filter((a) => a.materiaId === materiaId && a.data && diasAte(a.data) >= 0).sort(ordenarAvaliacoes)[0];

  const avaliacoesVisiveis = avaliacoes
    .filter((a) => filtroMateria === 'todas' || a.materiaId === filtroMateria)
    .filter((a) => filtroStatus === 'todas' || a.status === filtroStatus)
    .sort(ordenarAvaliacoes);

  /* ---------- Matérias ---------- */

  const novaMateria = () =>
    setDialogoMateria({
      modo: 'novo',
      dados: {
        ...MATERIA_VAZIA,
        tipo: filtroTipo === 'livre' ? 'livre' : 'faculdade',
        semestre: semestre !== 'todos' ? semestre : '',
      },
    });

  // Etapas do estudo por conta própria (ficam dentro do próprio item)
  const salvarEtapas = async (m, etapas) => {
    try {
      await updateDoc(doc(db, COL.materias, m.id), { etapas });
    } catch {
      toast({ title: 'Não foi possível salvar as etapas', tone: 'error' });
    }
  };
  const editarMateria = (m) =>
    setDialogoMateria({
      modo: 'editar',
      dados: {
        ...MATERIA_VAZIA,
        ...m,
        tipo: m.tipo === 'livre' ? 'livre' : 'faculdade',
        metaHorasSemana: m.metaHorasSemana ?? '',
        creditos: m.creditos ?? '',
        mediaAprovacao: m.mediaAprovacao ?? '',
        limiteFaltas: m.limiteFaltas ?? '',
        formulaMedia: m.formulaMedia || '',
        modoMedia: m.formulaMedia ? 'formula' : 'ponderada',
        horarios: (m.horarios || []).map((h) => ({
          ...h,
          diaSemana: String(h.diaSemana),
        })),
      },
    });

  const salvarMateria = async (e) => {
    e.preventDefault();
    const { modo, dados } = dialogoMateria;
    const nome = dados.nome.trim();
    if (!nome) return;
    const horarios = dados.horarios || [];
    if (horarios.some((h) => !horarioValido(h))) {
      setDialogoMateria((d) => ({
        ...d,
        erro: 'Confira os horários: cada um precisa de dia, início e fim, com o fim depois do início.',
      }));
      return;
    }
    const formula = dados.modoMedia === 'formula' ? (dados.formulaMedia || '').trim() : '';
    const erroF = formula ? erroDaFormula(formula) : null;
    if (erroF) {
      setDialogoMateria((d) => ({ ...d, erro: `Fórmula da média: ${erroF}.` }));
      return;
    }
    const campos = {
      tipo: dados.tipo === 'livre' ? 'livre' : 'faculdade',
      fonte: dados.fonte || '',
      link: (dados.link || '').trim(),
      metaHorasSemana: numeroOuNulo(dados.metaHorasSemana),
      prazo: dados.prazo || '',
      nome,
      professor: dados.professor.trim(),
      sala: dados.sala.trim(),
      cor: dados.cor,
      semestre: dados.semestre.trim(),
      creditos: numeroOuNulo(dados.creditos),
      mediaAprovacao: numeroOuNulo(dados.mediaAprovacao),
      formulaMedia: formula,
      limiteFaltas: numeroOuNulo(dados.limiteFaltas),
      horarios: horarios.map((h) => ({
        diaSemana: Number(h.diaSemana),
        inicio: h.inicio,
        fim: h.fim,
        local: (h.local || '').trim(),
      })),
    };
    try {
      if (modo === 'novo') {
        const ref = await addDoc(collection(db, COL.materias), {
          ...campos,
          arquivada: false,
          userId: user.uid,
          createdAt: Date.now(),
        });
        toast({ title: campos.tipo === 'livre' ? 'Estudo criado' : 'Matéria criada', description: nome, tone: 'success' });
        setParam('materia', ref.id);
      } else {
        await updateDoc(doc(db, COL.materias, dados.id), campos);
        toast({ title: 'Matéria atualizada', tone: 'success' });
      }
      setDialogoMateria(null);
    } catch {
      toast({ title: 'Não foi possível salvar', tone: 'error' });
    }
  };

  const arquivarMateria = async (m) => {
    try {
      await updateDoc(doc(db, COL.materias, m.id), { arquivada: !m.arquivada });
      toast({
        title: m.arquivada ? 'Matéria de volta às ativas' : 'Matéria arquivada',
        description: m.nome,
        action: {
          label: 'Desfazer',
          onClick: () =>
            updateDoc(doc(db, COL.materias, m.id), {
              arquivada: !!m.arquivada,
            }),
        },
      });
    } catch {
      toast({ title: 'Não foi possível salvar', tone: 'error' });
    }
  };

  const excluirMateria = async (m) => {
    const dela = avaliacoes.filter((a) => a.materiaId === m.id);
    const notas = anotacoes.filter((n) => n.materiaId === m.id);
    const suasFaltas = faltas.filter((f) => f.materiaId === m.id);
    // Faltas, cartões e lembretes da matéria vão junto (e voltam no Desfazer)
    const extras = [
      ...suasFaltas.map((x) => [COL.faltas, x]),
      ...flashcards.filter((x) => x.materiaId === m.id).map((x) => [COL.flashcards, x]),
      ...lembretes.filter((x) => x.materiaId === m.id).map((x) => [COL.lembretes, x]),
    ];
    const partes = [
      dela.length && `${dela.length} ${dela.length === 1 ? 'avaliação' : 'avaliações'}`,
      notas.length && `${notas.length} ${notas.length === 1 ? 'anotação' : 'anotações'}`,
      extras.length && `${extras.length} ${extras.length === 1 ? 'registro' : 'registros'} de faltas, flashcards e lembretes`,
    ].filter(Boolean);
    const ok = await confirm({
      title: `Excluir "${m.nome}"?`,
      description: partes.length
        ? `Também serão excluídos desta matéria: ${partes.join(', ')}. Se quiser só tirar da lista, use Arquivar.`
        : 'Se quiser só tirar da lista, use Arquivar.',
      confirmLabel: 'Excluir',
      destructive: true,
    });
    if (!ok) return;
    try {
      const { id, ...dados } = m;
      await Promise.all([
        deleteDoc(doc(db, COL.materias, id)),
        ...dela.map((a) => deleteDoc(doc(db, COL.avaliacoes, a.id))),
        ...notas.map((n) => deleteDoc(doc(db, COL.anotacoes, n.id))),
        ...extras.map(([col, x]) => deleteDoc(doc(db, col, x.id))),
      ]);
      const cancelar = removerDepois(notas.flatMap((n) => (n.anexos || []).map((a) => a.caminho)));
      setParams(new URLSearchParams(), { replace: false });
      toast({
        title: 'Matéria excluída',
        description: m.nome,
        duration: 6000,
        action: {
          label: 'Desfazer',
          onClick: () => {
            cancelar();
            return Promise.all([
              setDoc(doc(db, COL.materias, id), dados),
              ...dela.map(({ id: aid, ...ad }) => setDoc(doc(db, COL.avaliacoes, aid), ad)),
              ...notas.map(({ id: nid, ...nd }) => setDoc(doc(db, COL.anotacoes, nid), nd)),
              ...extras.map(([col, { id: xid, ...xd }]) => setDoc(doc(db, col, xid), xd)),
            ]);
          },
        },
      });
    } catch {
      toast({ title: 'Não foi possível excluir', tone: 'error' });
    }
  };

  /* ---------- Faltas ---------- */

  const registrarFalta = (m) => setDialogoFalta({ materia: m, dados: { ...FALTA_VAZIA, data: hojeIso() } });

  const salvarFalta = async (e) => {
    e.preventDefault();
    const { materia, dados } = dialogoFalta;
    const quantidade = numeroOuNulo(dados.quantidade) ?? 1;
    if (quantidade <= 0) return;
    try {
      await addDoc(collection(db, COL.faltas), {
        materiaId: materia.id,
        data: dados.data,
        quantidade,
        observacao: dados.observacao.trim(),
        userId: user.uid,
        createdAt: Date.now(),
      });
      setDialogoFalta(null);
      const r = resumoFaltas(materia, [...faltas.filter((f) => f.materiaId === materia.id), { quantidade }]);
      toast({
        title: 'Falta registrada',
        description: r.limite !== null ? `${materia.nome}: ${fmt(r.usadas, 1)} de ${fmt(r.limite, 1)}` : materia.nome,
        tone: r.alerta ? 'info' : 'success',
      });
    } catch {
      toast({ title: 'Não foi possível salvar', tone: 'error' });
    }
  };

  const excluirFalta = async (f) => {
    const { id, ...dados } = f;
    try {
      await deleteDoc(doc(db, COL.faltas, id));
      toast({
        title: 'Falta excluída',
        action: {
          label: 'Desfazer',
          onClick: () => setDoc(doc(db, COL.faltas, id), dados),
        },
      });
    } catch {
      toast({ title: 'Não foi possível excluir', tone: 'error' });
    }
  };

  /* ---------- Avaliações ---------- */

  const novaAvaliacao = (materiaId = '') => {
    const id = materiaId || (filtroMateria !== 'todas' ? filtroMateria : ativas.length === 1 ? ativas[0].id : '');
    setDialogoAvaliacao({
      modo: 'novo',
      dados: { ...AVALIACAO_VAZIA, materiaId: id },
    });
  };
  const editarAvaliacao = (a) =>
    setDialogoAvaliacao({
      modo: 'editar',
      dados: {
        ...AVALIACAO_VAZIA,
        ...a,
        peso: a.peso ?? '',
        nota: a.nota ?? '',
        notaMaxima: a.notaMaxima ?? '',
      },
    });

  const salvarAvaliacao = async (e) => {
    e.preventDefault();
    const { modo, dados } = dialogoAvaliacao;
    const titulo = dados.titulo.trim();
    if (!titulo || !dados.materiaId) return;
    const campos = {
      materiaId: dados.materiaId,
      tipo: dados.tipo,
      titulo,
      data: dados.data,
      hora: dados.hora,
      peso: numeroOuNulo(dados.peso),
      conteudo: dados.conteudo.trim(),
      status: dados.status,
      nota: numeroOuNulo(dados.nota),
      notaMaxima: numeroOuNulo(dados.notaMaxima),
    };
    try {
      if (modo === 'novo') {
        const ref = await addDoc(collection(db, COL.avaliacoes), {
          ...campos,
          userId: user.uid,
          createdAt: Date.now(),
        });
        // Atalho opcional: só cria o lembrete se o estudante marcou
        const dias = numeroOuNulo(dados.lembrarDias);
        const comLembrete = dados.lembrar && campos.data && dias !== null;
        if (comLembrete) {
          await addDoc(collection(db, COL.lembretes), {
            titulo,
            dataHora: juntarDataHora(campos.data, campos.hora),
            materiaId: campos.materiaId,
            avaliacaoId: ref.id,
            antecedencias: [dias],
            concluido: false,
            userId: user.uid,
            createdAt: Date.now(),
          });
        }
        toast({
          title: comLembrete ? 'Avaliação e lembrete criados' : 'Avaliação criada',
          description: campos.data ? `${titulo} · ${contagemRegressiva(campos.data)}` : titulo,
          tone: 'success',
        });
      } else {
        await updateDoc(doc(db, COL.avaliacoes, dados.id), campos);
        // Lembretes ligados acompanham a nova data e hora da avaliação
        const novaDataHora = juntarDataHora(campos.data, campos.hora);
        const ligados = lembretes.filter((l) => l.avaliacaoId === dados.id && !l.concluido && novaDataHora && l.dataHora !== novaDataHora);
        await Promise.all(ligados.map((l) => updateDoc(doc(db, COL.lembretes, l.id), { dataHora: novaDataHora })));
        toast({ title: 'Avaliação atualizada', description: ligados.length ? 'Lembrete atualizado para a nova data' : undefined, tone: 'success' });
      }
      setDialogoAvaliacao(null);
    } catch {
      toast({ title: 'Não foi possível salvar', tone: 'error' });
    }
  };

  /* ---------- Lembretes ---------- */

  const novoLembrete = () => setDialogoLembrete({ modo: 'novo', dados: { ...LEMBRETE_VAZIO, materiaId: aberta?.id || '' } });
  const editarLembrete = (l) =>
    setDialogoLembrete({
      modo: 'editar',
      dados: { ...LEMBRETE_VAZIO, ...l, data: dataDe(l), hora: horaDe(l), materiaId: l.materiaId || '', avaliacaoId: l.avaliacaoId || '' },
    });

  const salvarLembrete = async (e) => {
    e.preventDefault();
    const { modo, dados } = dialogoLembrete;
    const titulo = dados.titulo.trim();
    if (!titulo || !dados.data) return;
    const campos = {
      titulo,
      dataHora: juntarDataHora(dados.data, dados.hora),
      materiaId: dados.materiaId || '',
      avaliacaoId: dados.avaliacaoId || '',
      antecedencias: dados.antecedencias || [],
    };
    try {
      if (modo === 'novo') {
        await addDoc(collection(db, COL.lembretes), { ...campos, concluido: false, userId: user.uid, createdAt: Date.now() });
        toast({ title: 'Lembrete criado', description: `${titulo} · ${quandoLembrete(campos)}`, tone: 'success' });
      } else {
        await updateDoc(doc(db, COL.lembretes, dados.id), campos);
        toast({ title: 'Lembrete atualizado', tone: 'success' });
      }
      setDialogoLembrete(null);
    } catch {
      toast({ title: 'Não foi possível salvar', tone: 'error' });
    }
  };

  const alternarLembrete = (l) =>
    updateDoc(doc(db, COL.lembretes, l.id), { concluido: !l.concluido }).catch(() => toast({ title: 'Não foi possível salvar', tone: 'error' }));

  const excluirLembrete = async (l) => {
    const { id, ...dados } = l;
    try {
      await deleteDoc(doc(db, COL.lembretes, id));
      toast({ title: 'Lembrete excluído', description: l.titulo, action: { label: 'Desfazer', onClick: () => setDoc(doc(db, COL.lembretes, id), dados) } });
    } catch {
      toast({ title: 'Não foi possível excluir', tone: 'error' });
    }
  };

  const alternarAvaliacao = (a) => {
    const status = a.status === 'a_fazer' ? 'entregue' : 'a_fazer';
    updateDoc(doc(db, COL.avaliacoes, a.id), { status }).catch(() => toast({ title: 'Não foi possível salvar', tone: 'error' }));
  };

  const excluirAvaliacao = async (a) => {
    const { id, ...dados } = a;
    // Lembretes ligados a esta avaliação vão junto (e voltam no Desfazer)
    const ligados = lembretes.filter((l) => l.avaliacaoId === id);
    try {
      await deleteDoc(doc(db, COL.avaliacoes, id));
      await Promise.all(ligados.map((l) => deleteDoc(doc(db, COL.lembretes, l.id))));
      toast({
        title: 'Avaliação excluída',
        description: ligados.length ? `${a.titulo} e ${ligados.length === 1 ? '1 lembrete' : `${ligados.length} lembretes`}` : a.titulo,
        action: {
          label: 'Desfazer',
          onClick: () => {
            setDoc(doc(db, COL.avaliacoes, id), dados);
            ligados.forEach(({ id: lid, ...l }) => setDoc(doc(db, COL.lembretes, lid), l));
          },
        },
      });
    } catch {
      toast({ title: 'Não foi possível excluir', tone: 'error' });
    }
  };

  const abrir = (m) => {
    setParam('materia', m.id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Quanto falta tirar em cada avaliação sem nota, pela regra da matéria dela
  const precisaPorAvaliacao = useMemo(() => {
    const mapa = {};
    materias.forEach((m) => {
      const c = calcularMedia(
        m,
        avaliacoes.filter((a) => a.materiaId === m.id),
      );
      if (c.precisa !== null && !c.erro) c.pendentes.forEach((a) => (mapa[a.id] = c.precisa));
    });
    return mapa;
  }, [materias, avaliacoes]);

  const itemProps = (a) => ({
    avaliacao: a,
    materia: materiaPorId[a.materiaId],
    precisa: precisaPorAvaliacao[a.id] ?? null,
    onAlternar: alternarAvaliacao,
    onAbrir: editarAvaliacao,
    onExcluir: excluirAvaliacao,
  });

  /* ---------- Conteúdo ---------- */

  let conteudo;
  if (erro) {
    conteudo = (
      <EmptyState
        icon={AlertCircle}
        title="Não foi possível carregar"
        description="Confira a conexão. Se o problema continuar, as tabelas do Acadêmico podem ainda não existir no Supabase (rode o supabase/schema.sql)."
      />
    );
  } else if (carregando) {
    conteudo = (
      <div className="flex items-center gap-3 py-16 text-sm text-ink-400">
        <Spinner className="h-4 w-4" /> Carregando suas matérias...
      </div>
    );
  } else if (aberta) {
    conteudo = (
      <MateriaDetail
        key={aberta.id}
        materia={aberta}
        avaliacoes={avaliacoes.filter((a) => a.materiaId === aberta.id)}
        anotacoes={anotacoes.filter((n) => n.materiaId === aberta.id)}
        faltas={faltas.filter((f) => f.materiaId === aberta.id)}
        flashcards={flashcards.filter((c) => c.materiaId === aberta.id)}
        sessoes={sessoes}
        onSalvarEtapas={salvarEtapas}
        onRegistrarFalta={() => registrarFalta(aberta)}
        onExcluirFalta={excluirFalta}
        uid={user?.uid}
        secao={secao}
        notaId={notaId}
        onSecao={mudarSecao}
        onAbrirNota={abrirNota}
        onVoltar={() => setParams(new URLSearchParams())}
        onEditar={() => editarMateria(aberta)}
        onArquivar={() => arquivarMateria(aberta)}
        onExcluir={() => excluirMateria(aberta)}
        onNovaAvaliacao={() => novaAvaliacao(aberta.id)}
        onAbrirAvaliacao={editarAvaliacao}
        onAlternarAvaliacao={alternarAvaliacao}
        onExcluirAvaliacao={excluirAvaliacao}
      />
    );
  } else if (materias.length === 0) {
    conteudo = (
      <EmptyState
        icon={GraduationCap}
        title="Nada cadastrado ainda"
        description="Cadastre as matérias da faculdade ou o que você estuda por conta própria, como um curso online, um livro ou um plano feito com IA."
        action={
          <Button onClick={novaMateria}>
            <Plus /> Cadastrar o primeiro estudo
          </Button>
        }
      />
    );
  } else {
    conteudo = (
      <>
        <StatRow
          items={[
            { label: 'Matérias ativas', value: ativas.length },
            {
              label: 'Aulas hoje',
              value: aulasHoje.length,
              hint: aulasHoje.length ? `a partir das ${aulasHoje[0].inicio}` : 'dia livre',
            },
            {
              label: 'Prazos em 7 dias',
              value: proximos7.length + lembretesSemana.length,
              accent: proximos7.length + lembretesSemana.length > 0,
              hint: lembretesSemana.length ? `${proximos7.length} avaliações, ${lembretesSemana.length} lembretes` : undefined,
            },
            {
              label: 'Próxima avaliação',
              value: proximaAvaliacao ? contagemRegressiva(proximaAvaliacao.data) : '—',
              hint: proximaAvaliacao?.titulo || 'nada marcado',
            },
          ]}
        />

        <div className="mt-12 flex flex-col gap-3 sm:flex-row sm:items-center">
          {/* Quatro abas: no celular estreito a barra rola de lado */}
          <div className="-mx-1 overflow-x-auto px-1 sm:mx-0 sm:overflow-visible sm:px-0">
            <Segmented
              layoutId="faculdade-aba"
              value={aba}
              onChange={(v) => setParam('aba', v === 'materias' ? null : v, true)}
              options={ABAS.map((a) => ({
                ...a,
                count: a.value === 'avaliacoes' ? pendentes.length : undefined,
              }))}
              className="w-full min-w-max sm:w-auto"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
            {(aba === 'materias' || aba === 'boletim') && (
              <>
                {aba === 'materias' && temLivre && (
                  <Select aria-label="Tipo" value={filtroTipo} onChange={(e) => setFiltroTipo(e.target.value)} className="h-9 sm:h-9">
                    <option value="todos">Faculdade e por conta própria</option>
                    {TIPOS_MATERIA.map((t) => (
                      <option key={t.valor} value={t.valor}>
                        {t.nome}
                      </option>
                    ))}
                  </Select>
                )}
                {semestres.length > 0 && (
                  <Select aria-label="Semestre" value={semestre} onChange={(e) => setSemestre(e.target.value)} className="h-9 sm:h-9">
                    <option value="todos">Todos os semestres</option>
                    {semestres.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </Select>
                )}
                {materias.some((m) => m.arquivada) && (
                  <button
                    onClick={() => setVerArquivadas((v) => !v)}
                    className="rounded-lg px-2.5 py-2 text-xs text-ink-400 transition-colors hover:bg-ink-900 hover:text-ink-100"
                  >
                    {verArquivadas ? 'Esconder arquivadas' : 'Ver arquivadas'}
                  </button>
                )}
              </>
            )}
            {aba === 'avaliacoes' && (
              <>
                <Select aria-label="Matéria" value={filtroMateria} onChange={(e) => setFiltroMateria(e.target.value)} className="h-9 sm:h-9">
                  <option value="todas">Todas as matérias</option>
                  {materias.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.nome}
                    </option>
                  ))}
                </Select>
                <Select aria-label="Situação" value={filtroStatus} onChange={(e) => setFiltroStatus(e.target.value)} className="h-9 sm:h-9">
                  <option value="todas">Todas as situações</option>
                  {STATUS_AVALIACAO.map((s) => (
                    <option key={s.valor} value={s.valor}>
                      {s.nome}
                    </option>
                  ))}
                </Select>
              </>
            )}
          </div>
        </div>

        <div className="mt-8">
          {aba === 'materias' &&
            (materiasVisiveis.length ? (
              <LayoutGroup>
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  <AnimatePresence initial={false}>
                    {materiasVisiveis.map((m) => (
                      <MateriaCard key={m.id} materia={m} proxima={proximaDe(m.id)} minutosSemana={minutosNaSemana(sessoes, m.id)} onAbrir={abrir} />
                    ))}
                  </AnimatePresence>
                </div>
              </LayoutGroup>
            ) : (
              <EmptyState icon={BookMarked} title="Nenhuma matéria aqui" description="Troque o semestre ou mostre as arquivadas." />
            ))}

          {aba === 'boletim' &&
            (materiasBoletim.length ? (
              <Boletim materias={materiasBoletim} avaliacoes={avaliacoes} faltas={faltas} onAbrir={abrir} />
            ) : (
              <EmptyState
                icon={Sigma}
                title="Nenhuma matéria aqui"
                description="O boletim mostra só as matérias da faculdade. Troque o semestre ou mostre as arquivadas."
              />
            ))}

          {aba === 'lembretes' && (
            <Lembretes
              lembretes={lembretes}
              materiaPorId={materiaPorId}
              avaliacaoPorId={avaliacaoPorId}
              onNovo={novoLembrete}
              onEditar={editarLembrete}
              onAlternar={alternarLembrete}
              onExcluir={excluirLembrete}
            />
          )}

          {aba === 'estudo' && <Estudo materias={materias} flashcards={flashcards} sessoes={sessoes} uid={user?.uid} onAbrirMateria={abrir} />}

          {aba === 'grade' &&
            (aulas.length ? (
              <Grade aulas={aulas} agora={agora} onAbrir={abrir} />
            ) : (
              <EmptyState
                icon={CalendarRange}
                title="A grade está vazia"
                description="Adicione os dias e horários de aula nas suas matérias e eles aparecem aqui."
                action={
                  ativas[0] && (
                    <Button variant="outline" onClick={() => editarMateria(ativas[0])}>
                      Adicionar horários em {ativas[0].nome}
                    </Button>
                  )
                }
              />
            ))}

          {aba === 'avaliacoes' &&
            (avaliacoes.length === 0 ? (
              <EmptyState
                icon={CalendarClock}
                title="Nenhuma avaliação ainda"
                description="Cadastre provas, trabalhos, seminários e listas para acompanhar quantos dias faltam."
                action={
                  <Button onClick={() => novaAvaliacao()}>
                    <Plus /> Cadastrar a primeira avaliação
                  </Button>
                }
              />
            ) : avaliacoesVisiveis.length === 0 ? (
              <EmptyState
                icon={CalendarClock}
                title={filtroStatus === 'a_fazer' ? 'Nada a fazer' : 'Nada encontrado'}
                description={filtroStatus === 'a_fazer' ? 'Todas as avaliações deste filtro já foram entregues.' : 'Tente outra matéria ou situação.'}
              />
            ) : (
              <ul className={cn('max-w-3xl')}>
                <AnimatePresence initial={false}>
                  {avaliacoesVisiveis.map((a) => (
                    <AvaliacaoItem key={a.id} {...itemProps(a)} />
                  ))}
                </AnimatePresence>
              </ul>
            ))}
        </div>
      </>
    );
  }

  const podeCriarAvaliacao = materias.length > 0;

  return (
    <ModuleFrame
      id="faculdade"
      index="07"
      image={FaculdadeImg}
      title="Acadêmico"
      phrase="Faculdade e estudos por conta própria: matérias, cursos, etapas, avaliações e o caderno de cada aula."
      cta="Abrir o Acadêmico"
      stats={[
        { label: 'Matérias ativas', value: ativas.length },
        { label: 'Aulas na semana', value: aulas.length },
        { label: 'Avaliações a fazer', value: pendentes.length },
      ]}
      actions={
        <div className="flex flex-wrap gap-2">
          {podeCriarAvaliacao && aba === 'lembretes' && !aberta && (
            <Button variant="outline" onClick={novoLembrete}>
              <Bell /> Novo lembrete
            </Button>
          )}
          {podeCriarAvaliacao && (
            <Button variant="outline" onClick={() => novaAvaliacao(aberta?.id)}>
              <CalendarClock /> Nova avaliação
            </Button>
          )}
          <Button onClick={novaMateria}>
            <Plus /> Nova matéria
          </Button>
        </div>
      }
    >
      {conteudo}

      <Dialog
        open={!!dialogoMateria}
        onClose={() => setDialogoMateria(null)}
        title={
          dialogoMateria?.dados?.tipo === 'livre'
            ? dialogoMateria?.modo === 'editar'
              ? 'Editar estudo'
              : 'Novo estudo'
            : dialogoMateria?.modo === 'editar'
              ? 'Editar matéria'
              : 'Nova matéria'
        }
        size="lg"
        footer={
          <>
            <Button variant="ghost" onClick={() => setDialogoMateria(null)}>
              Cancelar
            </Button>
            <Button type="submit" form="materia-form">
              {dialogoMateria?.modo === 'editar' ? 'Salvar' : dialogoMateria?.dados?.tipo === 'livre' ? 'Criar' : 'Criar matéria'}
            </Button>
          </>
        }
      >
        {dialogoMateria && (
          <MateriaForm
            id="materia-form"
            value={dialogoMateria.dados}
            erro={dialogoMateria.erro}
            semestres={semestres}
            titulos={dialogoMateria.dados.id ? avaliacoes.filter((a) => a.materiaId === dialogoMateria.dados.id).map((a) => a.titulo) : []}
            onChange={(dados) => setDialogoMateria((d) => ({ ...d, dados, erro: null }))}
            onSubmit={salvarMateria}
          />
        )}
      </Dialog>

      <Dialog
        open={!!dialogoAvaliacao}
        onClose={() => setDialogoAvaliacao(null)}
        title={dialogoAvaliacao?.modo === 'editar' ? 'Editar avaliação' : 'Nova avaliação'}
        size="lg"
        footer={
          <>
            <Button variant="ghost" onClick={() => setDialogoAvaliacao(null)}>
              Cancelar
            </Button>
            <Button type="submit" form="avaliacao-form">
              {dialogoAvaliacao?.modo === 'editar' ? 'Salvar' : 'Criar avaliação'}
            </Button>
          </>
        }
      >
        {dialogoAvaliacao && (
          <AvaliacaoForm
            id="avaliacao-form"
            value={dialogoAvaliacao.dados}
            materias={materias.filter((m) => !m.arquivada || m.id === dialogoAvaliacao.dados.materiaId)}
            onChange={(dados) => setDialogoAvaliacao((d) => ({ ...d, dados }))}
            onSubmit={salvarAvaliacao}
            oferecerLembrete={dialogoAvaliacao.modo === 'novo'}
          />
        )}
      </Dialog>
      <Dialog
        open={!!dialogoLembrete}
        onClose={() => setDialogoLembrete(null)}
        title={dialogoLembrete?.modo === 'editar' ? 'Editar lembrete' : 'Novo lembrete'}
        size="lg"
        footer={
          <>
            <Button variant="ghost" onClick={() => setDialogoLembrete(null)}>
              Cancelar
            </Button>
            <Button type="submit" form="lembrete-form">
              {dialogoLembrete?.modo === 'editar' ? 'Salvar' : 'Criar lembrete'}
            </Button>
          </>
        }
      >
        {dialogoLembrete && (
          <LembreteForm
            id="lembrete-form"
            value={dialogoLembrete.dados}
            materias={materias.filter((m) => !m.arquivada || m.id === dialogoLembrete.dados.materiaId)}
            avaliacoes={avaliacoes}
            onChange={(dados) => setDialogoLembrete((d) => ({ ...d, dados }))}
            onSubmit={salvarLembrete}
          />
        )}
      </Dialog>

      <Dialog
        open={!!dialogoFalta}
        onClose={() => setDialogoFalta(null)}
        title="Registrar falta"
        description={dialogoFalta?.materia.nome}
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setDialogoFalta(null)}>
              Cancelar
            </Button>
            <Button type="submit" form="falta-form">
              Registrar
            </Button>
          </>
        }
      >
        {dialogoFalta && (
          <form id="falta-form" onSubmit={salvarFalta} className="grid gap-4 sm:grid-cols-2">
            <TextField
              label="Data"
              type="date"
              value={dialogoFalta.dados.data}
              onChange={(e) =>
                setDialogoFalta((d) => ({
                  ...d,
                  dados: { ...d.dados, data: e.target.value },
                }))
              }
            />
            <TextField
              label="Quantidade"
              type="number"
              min="0.5"
              step="0.5"
              inputMode="decimal"
              placeholder="1"
              hint="Aulas ou horas, como a instituição conta."
              value={dialogoFalta.dados.quantidade}
              onChange={(e) =>
                setDialogoFalta((d) => ({
                  ...d,
                  dados: { ...d.dados, quantidade: e.target.value },
                }))
              }
            />
            <Field label="Observação" className="sm:col-span-2">
              <Input
                placeholder="Opcional"
                value={dialogoFalta.dados.observacao}
                onChange={(e) =>
                  setDialogoFalta((d) => ({
                    ...d,
                    dados: { ...d.dados, observacao: e.target.value },
                  }))
                }
              />
            </Field>
          </form>
        )}
      </Dialog>
    </ModuleFrame>
  );
}
