import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AnimatePresence, LayoutGroup } from 'motion/react';
import { AlertCircle, BookMarked, CalendarClock, CalendarRange, GraduationCap, LayoutGrid, Plus } from 'lucide-react';
import { addDoc, collection, deleteDoc, doc, setDoc, updateDoc } from '@/lib/db';
import { db } from '@/lib/db';
import { COL } from '@/lib/collections';
import { cn } from '@/lib/utils';
import { useStudent } from '@/context/StudentContext';
import { ModuleFrame } from '@/components/layout/ModuleFrame';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Select } from '@/components/ui/field';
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
  MATERIA_VAZIA,
  STATUS_AVALIACAO,
  aulasDaSemana,
  contagemRegressiva,
  diasAte,
  horarioValido,
  numeroOuNulo,
  ordenarAvaliacoes,
  semestresDe,
} from '@/features/faculdade/lib/constants';
import { removerDepois } from '@/features/faculdade/lib/anexos';
import FaculdadeImg from '@/assets/modules/faculdade.jpg';

const ABAS = [
  { value: 'materias', label: 'Matérias', icon: BookMarked },
  { value: 'grade', label: 'Grade', icon: LayoutGrid },
  { value: 'avaliacoes', label: 'Avaliações', icon: CalendarClock },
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
  const anotacoes = anotacoesCol.itens;
  const materias = materiasCol.itens;
  const avaliacoes = avaliacoesCol.itens;
  const carregando = materiasCol.carregando || avaliacoesCol.carregando || anotacoesCol.carregando;
  const erro = materiasCol.erro || avaliacoesCol.erro || anotacoesCol.erro;

  const [semestre, setSemestre] = useState('todos');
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
  const secao = notaId || params.get('secao') === 'caderno' ? 'caderno' : 'geral';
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
    if (s === 'caderno') p.set('secao', s);
    else p.delete('secao');
    setParams(p, { replace: true });
  };

  const materiaPorId = useMemo(() => Object.fromEntries(materias.map((m) => [m.id, m])), [materias]);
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
    .filter((m) => semestre === 'todos' || (m.semestre || '').trim() === semestre)
    .sort((a, b) => (a.arquivada ? 1 : 0) - (b.arquivada ? 1 : 0) || a.nome.localeCompare(b.nome, 'pt-BR'));

  const proximaDe = (materiaId) => pendentes.filter((a) => a.materiaId === materiaId && a.data && diasAte(a.data) >= 0).sort(ordenarAvaliacoes)[0];

  const avaliacoesVisiveis = avaliacoes
    .filter((a) => filtroMateria === 'todas' || a.materiaId === filtroMateria)
    .filter((a) => filtroStatus === 'todas' || a.status === filtroStatus)
    .sort(ordenarAvaliacoes);

  /* ---------- Matérias ---------- */

  const novaMateria = () => setDialogoMateria({ modo: 'novo', dados: { ...MATERIA_VAZIA, semestre: semestre !== 'todos' ? semestre : '' } });
  const editarMateria = (m) =>
    setDialogoMateria({
      modo: 'editar',
      dados: {
        ...MATERIA_VAZIA,
        ...m,
        creditos: m.creditos ?? '',
        mediaAprovacao: m.mediaAprovacao ?? '',
        limiteFaltas: m.limiteFaltas ?? '',
        horarios: (m.horarios || []).map((h) => ({ ...h, diaSemana: String(h.diaSemana) })),
      },
    });

  const salvarMateria = async (e) => {
    e.preventDefault();
    const { modo, dados } = dialogoMateria;
    const nome = dados.nome.trim();
    if (!nome) return;
    const horarios = dados.horarios || [];
    if (horarios.some((h) => !horarioValido(h))) {
      setDialogoMateria((d) => ({ ...d, erro: 'Confira os horários: cada um precisa de dia, início e fim, com o fim depois do início.' }));
      return;
    }
    const campos = {
      nome,
      professor: dados.professor.trim(),
      sala: dados.sala.trim(),
      cor: dados.cor,
      semestre: dados.semestre.trim(),
      creditos: numeroOuNulo(dados.creditos),
      mediaAprovacao: numeroOuNulo(dados.mediaAprovacao),
      formulaMedia: dados.formulaMedia || '',
      limiteFaltas: numeroOuNulo(dados.limiteFaltas),
      horarios: horarios.map((h) => ({ diaSemana: Number(h.diaSemana), inicio: h.inicio, fim: h.fim, local: (h.local || '').trim() })),
    };
    try {
      if (modo === 'novo') {
        const ref = await addDoc(collection(db, COL.materias), { ...campos, arquivada: false, userId: user.uid, createdAt: Date.now() });
        toast({ title: 'Matéria criada', description: nome, tone: 'success' });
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
        action: { label: 'Desfazer', onClick: () => updateDoc(doc(db, COL.materias, m.id), { arquivada: !!m.arquivada }) },
      });
    } catch {
      toast({ title: 'Não foi possível salvar', tone: 'error' });
    }
  };

  const excluirMateria = async (m) => {
    const dela = avaliacoes.filter((a) => a.materiaId === m.id);
    const notas = anotacoes.filter((n) => n.materiaId === m.id);
    const partes = [dela.length && `${dela.length} ${dela.length === 1 ? 'avaliação' : 'avaliações'}`, notas.length && `${notas.length} ${notas.length === 1 ? 'anotação' : 'anotações'}`].filter(Boolean);
    const ok = await confirm({
      title: `Excluir "${m.nome}"?`,
      description: partes.length
        ? `Também serão excluídas: ${partes.join(' e ')} desta matéria. Se quiser só tirar da lista, use Arquivar.`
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
            ]);
          },
        },
      });
    } catch {
      toast({ title: 'Não foi possível excluir', tone: 'error' });
    }
  };

  /* ---------- Avaliações ---------- */

  const novaAvaliacao = (materiaId = '') => {
    const id = materiaId || (filtroMateria !== 'todas' ? filtroMateria : ativas.length === 1 ? ativas[0].id : '');
    setDialogoAvaliacao({ modo: 'novo', dados: { ...AVALIACAO_VAZIA, materiaId: id } });
  };
  const editarAvaliacao = (a) =>
    setDialogoAvaliacao({
      modo: 'editar',
      dados: { ...AVALIACAO_VAZIA, ...a, peso: a.peso ?? '', nota: a.nota ?? '', notaMaxima: a.notaMaxima ?? '' },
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
        await addDoc(collection(db, COL.avaliacoes), { ...campos, userId: user.uid, createdAt: Date.now() });
        toast({ title: 'Avaliação criada', description: campos.data ? `${titulo} · ${contagemRegressiva(campos.data)}` : titulo, tone: 'success' });
      } else {
        await updateDoc(doc(db, COL.avaliacoes, dados.id), campos);
        toast({ title: 'Avaliação atualizada', tone: 'success' });
      }
      setDialogoAvaliacao(null);
    } catch {
      toast({ title: 'Não foi possível salvar', tone: 'error' });
    }
  };

  const alternarAvaliacao = (a) => {
    const status = a.status === 'a_fazer' ? 'entregue' : 'a_fazer';
    updateDoc(doc(db, COL.avaliacoes, a.id), { status }).catch(() => toast({ title: 'Não foi possível salvar', tone: 'error' }));
  };

  const excluirAvaliacao = async (a) => {
    const { id, ...dados } = a;
    try {
      await deleteDoc(doc(db, COL.avaliacoes, id));
      toast({ title: 'Avaliação excluída', description: a.titulo, action: { label: 'Desfazer', onClick: () => setDoc(doc(db, COL.avaliacoes, id), dados) } });
    } catch {
      toast({ title: 'Não foi possível excluir', tone: 'error' });
    }
  };

  const abrir = (m) => {
    setParam('materia', m.id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const itemProps = (a) => ({
    avaliacao: a,
    materia: materiaPorId[a.materiaId],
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
        description="Confira a conexão. Se o problema continuar, as tabelas materias, avaliacoes e anotacoes podem ainda não existir no Supabase."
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
        title="Nenhuma matéria ainda"
        description="Cadastre as matérias do semestre com professor, sala e horários. A grade e as avaliações se organizam a partir delas."
        action={
          <Button onClick={novaMateria}>
            <Plus /> Cadastrar a primeira matéria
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
            { label: 'Aulas hoje', value: aulasHoje.length, hint: aulasHoje.length ? `a partir das ${aulasHoje[0].inicio}` : 'dia livre' },
            { label: 'Avaliações em 7 dias', value: proximos7.length, accent: proximos7.length > 0 },
            { label: 'Próxima avaliação', value: proximaAvaliacao ? contagemRegressiva(proximaAvaliacao.data) : '—', hint: proximaAvaliacao?.titulo || 'nada marcado' },
          ]}
        />

        <div className="mt-12 flex flex-col gap-3 sm:flex-row sm:items-center">
          <Segmented
            layoutId="faculdade-aba"
            value={aba}
            onChange={(v) => setParam('aba', v === 'materias' ? null : v, true)}
            options={ABAS.map((a) => ({ ...a, count: a.value === 'avaliacoes' ? pendentes.length : undefined }))}
            className="w-full sm:w-auto"
          />
          <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
            {aba === 'materias' && (
              <>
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
                      <MateriaCard key={m.id} materia={m} proxima={proximaDe(m.id)} onAbrir={abrir} />
                    ))}
                  </AnimatePresence>
                </div>
              </LayoutGroup>
            ) : (
              <EmptyState icon={BookMarked} title="Nenhuma matéria aqui" description="Troque o semestre ou mostre as arquivadas." />
            ))}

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
      title="Faculdade"
      phrase="Matérias, grade horária, avaliações e o caderno de cada aula, do jeito que a sua faculdade funciona."
      cta="Abrir a faculdade"
      stats={[
        { label: 'Matérias ativas', value: ativas.length },
        { label: 'Aulas na semana', value: aulas.length },
        { label: 'Avaliações a fazer', value: pendentes.length },
      ]}
      actions={
        <div className="flex flex-wrap gap-2">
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
        title={dialogoMateria?.modo === 'editar' ? 'Editar matéria' : 'Nova matéria'}
        size="lg"
        footer={
          <>
            <Button variant="ghost" onClick={() => setDialogoMateria(null)}>
              Cancelar
            </Button>
            <Button type="submit" form="materia-form">
              {dialogoMateria?.modo === 'editar' ? 'Salvar' : 'Criar matéria'}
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
          />
        )}
      </Dialog>
    </ModuleFrame>
  );
}
