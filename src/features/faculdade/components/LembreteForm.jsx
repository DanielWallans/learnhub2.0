import { cn } from '@/lib/utils';
import { Field, Select, TextField } from '@/components/ui/field';
import { ANTECEDENCIAS } from '@/features/faculdade/lib/lembretes';

// Criar/editar lembrete. Matéria, avaliação e avisos são opcionais.
export function LembreteForm({ id, value, onChange, onSubmit, materias, avaliacoes }) {
  const set = (campo) => (e) => onChange({ ...value, [campo]: e.target.value });
  const opcoesAvaliacao = avaliacoes.filter(
    (a) => (!value.materiaId || a.materiaId === value.materiaId) && (a.status === 'a_fazer' || a.id === value.avaliacaoId),
  );
  const alternar = (d) => {
    const atual = value.antecedencias || [];
    onChange({ ...value, antecedencias: atual.includes(d) ? atual.filter((x) => x !== d) : [...atual, d].sort((a, b) => a - b) });
  };

  return (
    <form id={id} onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2">
      <TextField
        className="sm:col-span-2"
        label="Lembrete"
        placeholder="Ex.: Entregar relatório, rematrícula..."
        value={value.titulo}
        onChange={set('titulo')}
        required
        autoFocus
      />
      <TextField label="Data" type="date" value={value.data} onChange={set('data')} required />
      <TextField label="Hora" type="time" value={value.hora} onChange={set('hora')} hint="Opcional" />

      <Field label="Matéria" hint="Opcional">
        <Select value={value.materiaId} onChange={(e) => onChange({ ...value, materiaId: e.target.value, avaliacaoId: '' })}>
          <option value="">Nenhuma</option>
          {materias.map((m) => (
            <option key={m.id} value={m.id}>
              {m.nome}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Avaliação" hint="Opcional">
        <Select
          value={value.avaliacaoId}
          onChange={(e) => {
            const av = avaliacoes.find((a) => a.id === e.target.value);
            onChange({ ...value, avaliacaoId: e.target.value, materiaId: av ? av.materiaId : value.materiaId });
          }}
          disabled={!opcoesAvaliacao.length}
        >
          <option value="">{opcoesAvaliacao.length ? 'Nenhuma' : 'Nenhuma a fazer'}</option>
          {opcoesAvaliacao.map((a) => (
            <option key={a.id} value={a.id}>
              {a.titulo}
            </option>
          ))}
        </Select>
      </Field>

      <Field label="Avisar no navegador" hint="Escolha quando receber o aviso. Sem hora marcada, o aviso sai às 8h." className="sm:col-span-2">
        <div className="flex flex-wrap gap-1.5">
          {ANTECEDENCIAS.map((a) => {
            const ativo = (value.antecedencias || []).includes(a.valor);
            return (
              <button
                key={a.valor}
                type="button"
                onClick={() => alternar(a.valor)}
                aria-pressed={ativo}
                className={cn(
                  'rounded-full border px-3 py-1.5 text-xs transition-colors [@media(pointer:coarse)]:py-2',
                  ativo ? 'border-ink-50 bg-ink-50 text-ink-950' : 'border-ink-700 text-ink-300 hover:border-ink-500 hover:text-ink-50',
                )}
              >
                {a.nome}
              </button>
            );
          })}
        </div>
      </Field>
    </form>
  );
}
