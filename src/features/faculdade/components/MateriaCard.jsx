import { motion } from 'motion/react';
import { Archive, CalendarClock, Clock, MapPin, User } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/primitives';
import { contagemRegressiva, corHex, dia, ehLivre, fonte, horarioValido, numeroOuNulo, paraMinutos, progressoEtapas } from '@/features/faculdade/lib/constants';
import { horasTexto } from '@/features/faculdade/lib/estudo';

export function MateriaCard({ materia, proxima, minutosSemana = 0, onAbrir }) {
  const livre = ehLivre(materia);
  const progresso = progressoEtapas(materia);
  const metaMin = (numeroOuNulo(materia.metaHorasSemana) || 0) * 60;
  const cor = corHex(materia.cor);
  const horarios = (materia.horarios || []).filter(horarioValido).sort((a, b) => a.diaSemana - b.diaSemana || paraMinutos(a.inicio) - paraMinutos(b.inicio));

  return (
    <motion.button
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.97, transition: { duration: 0.15 } }}
      transition={{ type: 'spring', stiffness: 380, damping: 34 }}
      onClick={() => onAbrir(materia)}
      className={cn(
        'group relative flex min-h-[168px] flex-col overflow-hidden rounded-2xl border border-ink-800 bg-ink-900 p-5 text-left transition-colors hover:border-ink-600',
        materia.arquivada && 'opacity-60',
      )}
    >
      <span className="absolute inset-x-0 top-0 h-1" style={{ backgroundColor: cor }} />
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-lg font-medium leading-snug tracking-tight text-ink-50">{materia.nome}</h3>
        {materia.arquivada ? (
          <Badge tone="muted">
            <Archive /> Arquivada
          </Badge>
        ) : livre ? (
          <Badge tone="muted">{fonte(materia.fonte)?.nome || 'Por conta própria'}</Badge>
        ) : (
          materia.semestre && <Badge tone="muted">{materia.semestre}</Badge>
        )}
      </div>

      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-400">
        {materia.professor && (
          <span className="flex items-center gap-1.5">
            <User className="h-3.5 w-3.5" /> {materia.professor}
          </span>
        )}
        {materia.sala && (
          <span className="flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5" /> {materia.sala}
          </span>
        )}
      </div>

      <div className="mt-auto pt-5">
        {livre && (progresso.total > 0 || metaMin > 0) ? (
          <div className="flex flex-col gap-2">
            {progresso.total > 0 && (
              <div>
                <div className="flex justify-between text-xs text-ink-400">
                  <span>
                    {progresso.feitas} de {progresso.total} etapas
                  </span>
                  <span className="font-mono text-ink-200">{Math.round(progresso.fracao * 100)}%</span>
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-ink-800">
                  <div className="h-full rounded-full" style={{ width: `${progresso.fracao * 100}%`, backgroundColor: cor }} />
                </div>
              </div>
            )}
            {metaMin > 0 && (
              <p className="font-mono text-[11px] text-ink-400">
                {horasTexto(minutosSemana)} de {horasTexto(metaMin)} nesta semana
              </p>
            )}
          </div>
        ) : horarios.length > 0 ? (
          <ul className="flex flex-wrap gap-1.5">
            {horarios.map((h, i) => (
              <li key={i} className="flex items-center gap-1 rounded-md border border-ink-800 px-1.5 py-0.5 font-mono text-[11px] text-ink-300">
                <Clock className="h-3 w-3 text-ink-500" />
                {dia(h.diaSemana)?.curto} {h.inicio}–{h.fim}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-xs text-ink-500">{livre ? 'Sem etapas nem meta' : 'Sem horários cadastrados'}</p>
        )}
        {proxima && (
          <p className="mt-3 flex items-center gap-1.5 truncate text-xs text-ink-300">
            <CalendarClock className="h-3.5 w-3.5 shrink-0 text-lime" />
            <span className="truncate">{proxima.titulo}</span>
            <span className="shrink-0 font-mono text-ink-400">· {contagemRegressiva(proxima.data)}</span>
          </p>
        )}
      </div>
    </motion.button>
  );
}
