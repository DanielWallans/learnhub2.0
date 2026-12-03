import { useState } from 'react';
import { AnimatePresence } from 'motion/react';
import {
  Archive,
  ArchiveRestore,
  ArrowLeft,
  ExternalLink,
  CalendarClock,
  Clock,
  Layers,
  LayoutDashboard,
  MapPin,
  NotebookPen,
  Pencil,
  Plus,
  Scale,
  Trash2,
  User,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { EmptyState, Section, Segmented } from '@/components/ui/primitives';
import { Caderno } from '@/features/faculdade/components/Caderno';
import { Etapas } from '@/features/faculdade/components/Etapas';
import { horasTexto, minutosNaSemana } from '@/features/faculdade/lib/estudo';
import { Flashcards } from '@/features/faculdade/components/Flashcards';
import { FaltasSection, NotasSection } from '@/features/faculdade/components/Desempenho';
import { calcularMedia, fmt, resumoFaltas } from '@/features/faculdade/lib/notas';
import { AvaliacaoItem } from '@/features/faculdade/components/AvaliacaoItem';
import {
  contagemRegressiva,
  corHex,
  dataCurta,
  dia,
  ehLivre,
  fonte,
  horarioValido,
  numeroOuNulo,
  ordenarAvaliacoes,
  paraMinutos,
  progressoEtapas,
} from '@/features/faculdade/lib/constants';

function Numero({ label, valor, detalhe, destaque }) {
  return (
    <div className="border-l border-ink-800 pl-4">
      <p className="text-xs text-ink-400">{label}</p>
      <p className={`mt-1.5 truncate font-mono text-xl tracking-tight tabular-nums sm:text-2xl ${destaque ? 'text-lime' : 'text-ink-50'}`}>{valor}</p>
      {detalhe && <p className="mt-1 truncate text-xs text-ink-500">{detalhe}</p>}
    </div>
  );
}

export function MateriaDetail({
  materia,
  avaliacoes,
  anotacoes,
  faltas,
  flashcards = [],
  sessoes = [],
  onSalvarEtapas,
  uid,
  secao,
  notaId,
  onSecao,
  onAbrirNota,
  onVoltar,
  onEditar,
  onArquivar,
  onExcluir,
  onNovaAvaliacao,
  onAbrirAvaliacao,
  onAlternarAvaliacao,
  onExcluirAvaliacao,
  onRegistrarFalta,
  onExcluirFalta,
}) {
  const [verFeitas, setVerFeitas] = useState(false);

  // Anotação aberta ocupa a tela toda
  if (notaId) {
    return <Caderno materia={materia} anotacoes={anotacoes} uid={uid} notaId={notaId} onAbrirNota={onAbrirNota} />;
  }
  const cor = corHex(materia.cor);
  const horarios = (materia.horarios || []).filter(horarioValido).sort((a, b) => a.diaSemana - b.diaSemana || paraMinutos(a.inicio) - paraMinutos(b.inicio));
  const ordenadas = [...avaliacoes].sort(ordenarAvaliacoes);
  const pendentes = ordenadas.filter((a) => a.status === 'a_fazer');
  const feitas = ordenadas.filter((a) => a.status !== 'a_fazer');
  const proxima = pendentes.find((a) => a.data) || null;
  const minutosSemana = horarios.reduce((s, h) => s + paraMinutos(h.fim) - paraMinutos(h.inicio), 0);
  const media = numeroOuNulo(materia.mediaAprovacao);
  const limite = numeroOuNulo(materia.limiteFaltas);
  const creditos = numeroOuNulo(materia.creditos);
  const calculo = calcularMedia(materia, avaliacoes);
  const faltasResumo = resumoFaltas(materia, faltas);
  const pendentesNaMedia = new Set(calculo.pendentes.map((a) => a.id));
  const livre = ehLivre(materia);
  const progresso = progressoEtapas(materia);
  const estudadosSemana = minutosNaSemana(sessoes, materia.id);
  const metaMin = (numeroOuNulo(materia.metaHorasSemana) || 0) * 60;
  const fonteInfo = fonte(materia.fonte);
  const textoAulas = minutosSemana
    ? `${horarios.length} ${horarios.length === 1 ? 'aula' : 'aulas'} por semana, ${Math.floor(minutosSemana / 60)}h${minutosSemana % 60 ? String(minutosSemana % 60).padStart(2, '0') : ''} em sala`
    : undefined;

  const props = (a) => ({
    avaliacao: a,
    materia,
    mostrarMateria: false,
    precisa: pendentesNaMedia.has(a.id) ? calculo.precisa : null,
    onAlternar: onAlternarAvaliacao,
    onAbrir: onAbrirAvaliacao,
    onExcluir: onExcluirAvaliacao,
  });

  return (
    <div>
      <button onClick={onVoltar} className="-ml-1 flex items-center gap-1.5 rounded-md px-1 py-1 text-sm text-ink-400 transition-colors hover:text-ink-50">
        <ArrowLeft className="h-4 w-4" /> Voltar
      </button>

      <div className="mt-6 flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0 max-w-3xl">
          <p className="flex flex-wrap items-center gap-2 text-sm text-ink-400">
            <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: cor }} />
            {livre ? `Por conta própria${fonteInfo ? ` · ${fonteInfo.nome}` : ''}` : materia.semestre || 'Sem semestre'}
            {materia.arquivada && <span className="text-ink-300">· Arquivada</span>}
          </p>
          <h2 className="mt-2 text-3xl font-semibold tracking-[-0.035em] text-ink-50 sm:text-4xl">{materia.nome}</h2>
          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-ink-300">
            {materia.professor && (
              <span className="flex items-center gap-1.5">
                <User className="h-4 w-4 text-ink-500" /> {materia.professor}
              </span>
            )}
            {materia.sala && (
              <span className="flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-ink-500" /> {materia.sala}
              </span>
            )}
            {materia.link && /^https?:\/\//i.test(materia.link) && (
              <a
                href={materia.link}
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-w-0 items-center gap-1.5 text-ink-100 underline decoration-ink-600 underline-offset-4 hover:decoration-ink-200"
              >
                <ExternalLink className="h-4 w-4 shrink-0 text-ink-500" />
                <span className="truncate">{materia.link.replace(/^https?:\/\/(www\.)?/i, '').slice(0, 48)}</span>
              </a>
            )}
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={onEditar}>
            <Pencil /> Editar
          </Button>
          <Button variant="outline" size="sm" onClick={onArquivar}>
            {materia.arquivada ? (
              <>
                <ArchiveRestore /> Desarquivar
              </>
            ) : (
              <>
                <Archive /> Arquivar
              </>
            )}
          </Button>
          <Button variant="danger" size="icon-sm" onClick={onExcluir} aria-label="Excluir matéria">
            <Trash2 />
          </Button>
        </div>
      </div>

      {livre ? (
        <div className="mt-10 grid grid-cols-2 gap-y-6 sm:grid-cols-4">
          <Numero
            label="Progresso"
            valor={progresso.total ? `${Math.round(progresso.fracao * 100)}%` : '—'}
            detalhe={progresso.total ? `${progresso.feitas} de ${progresso.total} etapas` : 'sem etapas'}
            destaque={progresso.total > 0 && progresso.feitas === progresso.total}
          />
          <Numero
            label="Esta semana"
            valor={horasTexto(estudadosSemana)}
            detalhe={metaMin ? `meta de ${horasTexto(metaMin)}${estudadosSemana >= metaMin ? ' · batida' : ''}` : 'sem meta'}
            destaque={metaMin > 0 && estudadosSemana >= metaMin}
          />
          <Numero
            label="Terminar até"
            valor={materia.prazo ? contagemRegressiva(materia.prazo) : '—'}
            detalhe={materia.prazo ? dataCurta(materia.prazo) : 'sem prazo'}
          />
          <Numero
            label="Próxima entrega"
            valor={proxima ? contagemRegressiva(proxima.data) : '—'}
            detalhe={proxima ? proxima.titulo : 'nada marcado'}
            destaque={!!proxima}
          />
        </div>
      ) : (
        <div className="mt-10 grid grid-cols-2 gap-y-6 sm:grid-cols-4">
          <Numero label="A fazer" valor={pendentes.length} detalhe={`${feitas.length} entregues ou corrigidas`} />
          <Numero
            label="Próxima avaliação"
            valor={proxima ? contagemRegressiva(proxima.data) : '—'}
            detalhe={proxima ? proxima.titulo : 'nada marcado'}
            destaque={!!proxima}
          />
          <Numero
            label={calculo.final ? 'Média final' : 'Média até agora'}
            valor={calculo.erro ? '!' : fmt(calculo.atual)}
            detalhe={calculo.erro ? 'fórmula com erro' : calculo.meta !== null ? `aprovação com ${fmt(calculo.meta)}` : 'sem média definida'}
            destaque={['aprovado', 'garantido', 'na_media'].includes(calculo.situacao)}
          />
          <Numero
            label="Faltas"
            valor={faltasResumo.limite !== null ? `${fmt(faltasResumo.usadas, 1)}/${fmt(faltasResumo.limite, 1)}` : fmt(faltasResumo.usadas, 1)}
            detalhe={
              faltasResumo.estourou
                ? 'passou do limite'
                : faltasResumo.alerta
                  ? 'perto do limite'
                  : faltasResumo.limite !== null
                    ? `restam ${fmt(faltasResumo.restantes, 1)}`
                    : 'sem limite definido'
            }
          />
        </div>
      )}

      <div className="-mx-1 mt-12 overflow-x-auto px-1 sm:mx-0 sm:overflow-visible sm:px-0">
        <Segmented
          layoutId="materia-secao"
          value={secao}
          onChange={onSecao}
          options={[
            { value: 'geral', label: 'Visão geral', icon: LayoutDashboard },
            { value: 'caderno', label: 'Caderno', icon: NotebookPen, count: anotacoes.length },
            { value: 'flashcards', label: 'Flashcards', icon: Layers, count: flashcards.length },
          ]}
          className="w-full min-w-max sm:w-auto"
        />
      </div>

      {secao === 'flashcards' ? (
        <div className="mt-8">
          <Flashcards materia={materia} cartoes={flashcards} anotacoes={anotacoes} uid={uid} />
        </div>
      ) : secao === 'caderno' ? (
        <div className="mt-8">
          <Caderno materia={materia} anotacoes={anotacoes} uid={uid} notaId={null} onAbrirNota={onAbrirNota} />
        </div>
      ) : (
        <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
          <div className="flex min-w-0 flex-col gap-10">
            {livre && <Etapas materia={materia} onSalvar={onSalvarEtapas} />}
            <Section
              title={livre ? 'Provas e entregas' : 'Avaliações'}
              icon={CalendarClock}
              action={
                <Button size="sm" variant="outline" onClick={onNovaAvaliacao}>
                  <Plus /> Nova avaliação
                </Button>
              }
            >
              {avaliacoes.length === 0 ? (
                <EmptyState
                  className="py-4"
                  title={livre ? 'Nada marcado' : 'Nenhuma avaliação'}
                  description={
                    livre
                      ? 'Opcional: cadastre um projeto, uma prova de certificação ou um exercício com data.'
                      : 'Cadastre as provas, trabalhos e entregas desta matéria para ver a contagem regressiva.'
                  }
                />
              ) : (
                <>
                  {pendentes.length > 0 ? (
                    <ul>
                      <AnimatePresence initial={false}>
                        {pendentes.map((a) => (
                          <AvaliacaoItem key={a.id} {...props(a)} />
                        ))}
                      </AnimatePresence>
                    </ul>
                  ) : (
                    <p className="py-2 text-sm text-ink-400">Nada a fazer nesta matéria.</p>
                  )}
                  {feitas.length > 0 && (
                    <div className="mt-4">
                      <button onClick={() => setVerFeitas((v) => !v)} className="text-xs text-ink-400 transition-colors hover:text-ink-100">
                        {verFeitas ? 'Esconder' : 'Mostrar'} entregues e corrigidas ({feitas.length})
                      </button>
                      {verFeitas && (
                        <ul className="mt-2">
                          <AnimatePresence initial={false}>
                            {feitas.map((a) => (
                              <AvaliacaoItem key={a.id} {...props(a)} />
                            ))}
                          </AnimatePresence>
                        </ul>
                      )}
                    </div>
                  )}
                </>
              )}
            </Section>
          </div>

          <div className="flex flex-col gap-10">
            {!livre && <NotasSection calculo={calculo} onEditar={onEditar} />}
            {!livre && <FaltasSection faltas={faltas} resumo={faltasResumo} onRegistrar={onRegistrarFalta} onExcluir={onExcluirFalta} onEditar={onEditar} />}
            <Section title={livre ? 'Horários de estudo' : 'Horários'} icon={Clock} description={livre ? undefined : textoAulas}>
              {horarios.length ? (
                <ul className="flex flex-col gap-2">
                  {horarios.map((h, i) => (
                    <li key={i} className="flex items-center justify-between gap-3 text-sm">
                      <span className="text-ink-100">{dia(h.diaSemana)?.nome}</span>
                      <span className="flex min-w-0 items-center gap-3 text-ink-400">
                        {(h.local || materia.sala) && <span className="truncate text-xs">{h.local || materia.sala}</span>}
                        <span className="shrink-0 font-mono text-ink-200">
                          {h.inicio}–{h.fim}
                        </span>
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-ink-400">
                  Nenhum horário.{' '}
                  <button onClick={onEditar} className="text-ink-100 underline decoration-ink-600 underline-offset-4 hover:decoration-ink-200">
                    Adicionar
                  </button>
                </p>
              )}
            </Section>

            {!livre && (
              <Section title="Regras da matéria" icon={Scale} description="Você define conforme a sua instituição.">
                <dl className="flex flex-col gap-2 text-sm">
                  <div className="flex justify-between gap-3">
                    <dt className="text-ink-400">Média para aprovação</dt>
                    <dd className="font-mono text-ink-100">{media ?? 'não definida'}</dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-ink-400">Limite de faltas</dt>
                    <dd className="font-mono text-ink-100">{limite ?? 'não definido'}</dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="shrink-0 text-ink-400">Cálculo da média</dt>
                    <dd className="min-w-0 truncate text-right font-mono text-ink-100" title={materia.formulaMedia || undefined}>
                      {materia.formulaMedia || 'pelos pesos'}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-ink-400">Créditos</dt>
                    <dd className="font-mono text-ink-100">{creditos ?? 'não informado'}</dd>
                  </div>
                </dl>
              </Section>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
