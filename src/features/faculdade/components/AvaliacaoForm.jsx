import { Field, Select, Textarea, TextField } from '@/components/ui/field';
import { STATUS_AVALIACAO, TIPOS_AVALIACAO, corHex } from '@/features/faculdade/lib/constants';
import { ANTECEDENCIAS } from '@/features/faculdade/lib/lembretes';

// Criar/editar avaliação (prova, trabalho, seminário...). Peso e nota são opcionais.
export function AvaliacaoForm({ id, value, onChange, onSubmit, materias, erro, oferecerLembrete = false }) {
  const set = (campo) => (e) => onChange({ ...value, [campo]: e.target.value });
  const materia = materias.find((m) => m.id === value.materiaId);

  return (
    <form id={id} onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2">
      <Field label="Matéria">
        <div className="relative">
          {materia && (
            <span
              className="pointer-events-none absolute left-3 top-1/2 z-10 h-2.5 w-2.5 -translate-y-1/2 rounded-full"
              style={{ backgroundColor: corHex(materia.cor) }}
            />
          )}
          <Select value={value.materiaId} onChange={set('materiaId')} required className={materia ? 'pl-8' : undefined}>
            <option value="" disabled>
              Escolha a matéria
            </option>
            {materias.map((m) => (
              <option key={m.id} value={m.id}>
                {m.nome}
              </option>
            ))}
          </Select>
        </div>
      </Field>
      <Field label="Tipo">
        <Select value={value.tipo} onChange={set('tipo')}>
          {TIPOS_AVALIACAO.map((t) => (
            <option key={t.valor} value={t.valor}>
              {t.nome}
            </option>
          ))}
        </Select>
      </Field>

      <TextField
        className="sm:col-span-2"
        label="Título"
        placeholder="Ex.: P1, Trabalho em grupo, Lista 3..."
        value={value.titulo}
        onChange={set('titulo')}
        required
      />
      <TextField label="Data" type="date" value={value.data} onChange={set('data')} />
      <TextField label="Hora" type="time" value={value.hora} onChange={set('hora')} />

      <Field label="Conteúdo" className="sm:col-span-2">
        <Textarea rows={3} placeholder="O que cai, capítulos, orientações do professor..." value={value.conteudo} onChange={set('conteudo')} />
      </Field>

      <TextField
        label="Peso"
        type="number"
        min="0"
        step="0.1"
        inputMode="decimal"
        placeholder="Opcional"
        hint="Usado na média pelos pesos. Sem peso, conta 1."
        value={value.peso}
        onChange={set('peso')}
      />
      <Field label="Situação">
        <Select value={value.status} onChange={set('status')}>
          {STATUS_AVALIACAO.map((s) => (
            <option key={s.valor} value={s.valor}>
              {s.nome}
            </option>
          ))}
        </Select>
      </Field>

      {value.status === 'corrigida' && (
        <>
          <TextField label="Nota" type="number" min="0" step="0.01" inputMode="decimal" placeholder="Ex.: 8,5" value={value.nota} onChange={set('nota')} />
          <TextField
            label="Nota máxima"
            type="number"
            min="0"
            step="0.01"
            inputMode="decimal"
            placeholder="Ex.: 10"
            value={value.notaMaxima}
            onChange={set('notaMaxima')}
          />
        </>
      )}

      {oferecerLembrete && (
        <div className="flex flex-col gap-3 rounded-lg border border-ink-800 p-3 sm:col-span-2 sm:flex-row sm:items-center">
          <label className="flex flex-1 items-center gap-2.5 text-sm text-ink-200">
            <input
              type="checkbox"
              checked={!!value.lembrar}
              onChange={(e) => onChange({ ...value, lembrar: e.target.checked })}
              disabled={!value.data}
              className="h-4 w-4 accent-lime"
            />
            {value.data ? 'Criar um lembrete para esta avaliação' : 'Defina a data para criar um lembrete'}
          </label>
          {value.lembrar && value.data && (
            <Select aria-label="Quantos dias antes" value={value.lembrarDias ?? ''} onChange={set('lembrarDias')} required className="h-9 sm:h-9 sm:w-48">
              <option value="" disabled>
                Lembrar quando?
              </option>
              {ANTECEDENCIAS.map((a) => (
                <option key={a.valor} value={a.valor}>
                  {a.nome}
                </option>
              ))}
            </Select>
          )}
        </div>
      )}

      {erro && <p className="text-sm text-ink-50 sm:col-span-2">{erro}</p>}
    </form>
  );
}
