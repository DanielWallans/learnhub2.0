import { Check, Plus, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Field, Input, Select, TextField } from '@/components/ui/field';
import { Segmented } from '@/components/ui/primitives';
import { CORES, DIAS, FONTES, HORARIO_VAZIO, TIPOS_MATERIA } from '@/features/faculdade/lib/constants';
import { erroDaFormula } from '@/features/faculdade/lib/notas';

// Criar/editar matéria. Tudo começa em branco: o estudante decide cada valor.
export function MateriaForm({ id, value, onChange, onSubmit, erro, semestres, titulos = [] }) {
  const set = (campo) => (e) => onChange({ ...value, [campo]: e.target.value });
  const erroFormula = value.modoMedia === 'formula' ? erroDaFormula(value.formulaMedia) : null;
  const horarios = value.horarios || [];
  const setHorario = (i, campo, v) =>
    onChange({
      ...value,
      horarios: horarios.map((h, j) => (j === i ? { ...h, [campo]: v } : h)),
    });

  const livre = value.tipo === 'livre';

  return (
    <form id={id} onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2">
      <Field label="O que é" className="sm:col-span-2">
        <Segmented
          size="sm"
          layoutId="materia-tipo"
          value={livre ? 'livre' : 'faculdade'}
          onChange={(tipo) => onChange({ ...value, tipo })}
          options={TIPOS_MATERIA.map((t) => ({ value: t.valor, label: t.nome }))}
          className="self-start"
        />
      </Field>
      <TextField
        className="sm:col-span-2"
        label={livre ? 'O que você está estudando' : 'Nome da matéria'}
        placeholder={livre ? 'Ex.: Java, Inglês, Excel, Python com IA...' : 'Ex.: Cálculo I, Anatomia, Direito Civil...'}
        value={value.nome}
        onChange={set('nome')}
        autoFocus
        required
      />
      {livre ? (
        <>
          <Field label="Como você estuda" hint="Opcional">
            <Select value={value.fonte || ''} onChange={set('fonte')}>
              <option value="">Escolha</option>
              {FONTES.map((f) => (
                <option key={f.valor} value={f.valor}>
                  {f.nome}
                </option>
              ))}
            </Select>
          </Field>
          <TextField label="Link" type="url" placeholder="Opcional: curso, playlist, conversa..." value={value.link || ''} onChange={set('link')} />
          <TextField
            label="Meta por semana (horas)"
            type="number"
            min="0"
            step="0.5"
            inputMode="decimal"
            placeholder="Opcional"
            hint="Conta as sessões do Pomodoro."
            value={value.metaHorasSemana ?? ''}
            onChange={set('metaHorasSemana')}
          />
          <TextField label="Terminar até" type="date" hint="Opcional" value={value.prazo || ''} onChange={set('prazo')} />
        </>
      ) : (
        <>
          <TextField label="Professor(a)" placeholder="Opcional" value={value.professor} onChange={set('professor')} />
          <TextField label="Sala" placeholder="Opcional" value={value.sala} onChange={set('sala')} />

          <Field label="Semestre" hint="Use o formato que preferir. Serve para filtrar as matérias.">
            <Input list="faculdade-semestres" placeholder="Ex.: 2026.1" value={value.semestre} onChange={set('semestre')} />
            <datalist id="faculdade-semestres">
              {semestres.map((s) => (
                <option key={s} value={s} />
              ))}
            </datalist>
          </Field>
          <TextField
            label="Créditos"
            type="number"
            min="0"
            step="1"
            inputMode="numeric"
            placeholder="Ex.: 4"
            value={value.creditos}
            onChange={set('creditos')}
          />
        </>
      )}

      <Field label="Cor" className="sm:col-span-2">
        <div className="flex flex-wrap gap-2">
          {CORES.map((c) => {
            const ativa = value.cor === c.valor;
            return (
              <button
                key={c.valor}
                type="button"
                onClick={() => onChange({ ...value, cor: ativa ? '' : c.valor })}
                aria-label={c.nome}
                aria-pressed={ativa}
                title={c.nome}
                className={cn(
                  'flex h-8 w-8 items-center justify-center rounded-full ring-offset-2 ring-offset-ink-900 transition-transform hover:scale-110 [@media(pointer:coarse)]:h-10 [@media(pointer:coarse)]:w-10',
                  ativa && 'ring-2 ring-ink-50',
                )}
                style={{ backgroundColor: c.hex }}
              >
                {ativa && <Check className="h-4 w-4 text-ink-950" strokeWidth={3} />}
              </button>
            );
          })}
        </div>
      </Field>

      <Field label={livre ? 'Horários de estudo' : 'Horários das aulas'} hint={livre ? 'Opcional. Aparecem na Grade.' : undefined} className="sm:col-span-2">
        <div className="flex flex-col gap-2">
          {horarios.length === 0 && (
            <p className="text-xs text-ink-500">{livre ? 'Nenhum horário fixo.' : 'Nenhum horário. Adicione os dias e horas em que a matéria acontece.'}</p>
          )}
          {horarios.map((h, i) => (
            <div
              key={i}
              className="grid grid-cols-[1fr_auto] gap-2 rounded-xl border border-ink-800 p-2 sm:grid-cols-[minmax(0,1.1fr)_minmax(0,0.8fr)_minmax(0,0.8fr)_minmax(0,1fr)_auto] sm:border-0 sm:p-0"
            >
              <Select aria-label="Dia da semana" value={h.diaSemana} onChange={(e) => setHorario(i, 'diaSemana', e.target.value)} required>
                <option value="" disabled>
                  Dia
                </option>
                {DIAS.map((d) => (
                  <option key={d.valor} value={d.valor}>
                    {d.nome}
                  </option>
                ))}
              </Select>
              <button
                type="button"
                onClick={() =>
                  onChange({
                    ...value,
                    horarios: horarios.filter((_, j) => j !== i),
                  })
                }
                className="flex h-11 w-11 items-center justify-center rounded-lg text-ink-400 transition-colors hover:bg-ink-800 hover:text-ink-50 sm:order-last sm:h-10 sm:w-10"
                aria-label="Remover horário"
              >
                <X className="h-4 w-4" />
              </button>
              <div className="col-span-2 grid grid-cols-2 gap-2 sm:contents">
                <Input type="time" aria-label="Início" value={h.inicio} onChange={(e) => setHorario(i, 'inicio', e.target.value)} required />
                <Input type="time" aria-label="Fim" value={h.fim} onChange={(e) => setHorario(i, 'fim', e.target.value)} required />
              </div>
              <Input
                className="col-span-2 sm:col-span-1"
                aria-label="Local"
                placeholder="Local (opcional)"
                value={h.local}
                onChange={(e) => setHorario(i, 'local', e.target.value)}
              />
            </div>
          ))}
          <Button
            variant="outline"
            size="sm"
            className="self-start"
            onClick={() =>
              onChange({
                ...value,
                horarios: [...horarios, { ...HORARIO_VAZIO }],
              })
            }
          >
            <Plus /> Adicionar horário
          </Button>
        </div>
      </Field>

      {!livre && (
        <>
          <TextField
            label="Média para aprovação"
            type="number"
            min="0"
            step="0.1"
            inputMode="decimal"
            placeholder="Ex.: 7"
            hint="Opcional. Você define a regra da sua instituição."
            value={value.mediaAprovacao}
            onChange={set('mediaAprovacao')}
          />
          <TextField
            label="Limite de faltas"
            type="number"
            min="0"
            step="1"
            inputMode="numeric"
            placeholder="Ex.: 15"
            hint="Opcional. Em aulas ou horas, como a instituição conta."
            value={value.limiteFaltas}
            onChange={set('limiteFaltas')}
          />

          <Field label="Como a média é calculada" className="sm:col-span-2">
            <div className="flex flex-col gap-3">
              <Segmented
                size="sm"
                layoutId="materia-modo-media"
                value={value.modoMedia}
                onChange={(modoMedia) => onChange({ ...value, modoMedia })}
                options={[
                  { value: 'ponderada', label: 'Pelos pesos' },
                  { value: 'formula', label: 'Fórmula própria' },
                ]}
                className="self-start"
              />
              {value.modoMedia === 'formula' ? (
                <>
                  <Input
                    value={value.formulaMedia}
                    onChange={set('formulaMedia')}
                    placeholder="Ex.: (P1 + P2 * 2 + [Trabalho final]) / 4"
                    aria-label="Fórmula da média"
                    className="font-mono"
                  />
                  <p className={erroFormula ? 'text-xs text-ink-50' : 'text-xs text-ink-500'}>
                    {erroFormula || 'Use o título das avaliações (entre colchetes quando tiver espaço), números e + − × ÷ com parênteses.'}
                    {!erroFormula && titulos.length > 0 && <span className="mt-1 block">Avaliações desta matéria: {titulos.join(', ')}</span>}
                  </p>
                </>
              ) : (
                <p className="text-xs text-ink-500">Média ponderada pelo peso de cada avaliação. Avaliação sem peso conta como peso 1.</p>
              )}
            </div>
          </Field>
        </>
      )}

      {erro && <p className="text-sm text-ink-50 sm:col-span-2">{erro}</p>}
    </form>
  );
}
