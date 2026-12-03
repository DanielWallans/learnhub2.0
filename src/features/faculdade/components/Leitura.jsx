import { blocos, trechosInline } from '@/features/faculdade/lib/texto';

function Inline({ texto }) {
  return trechosInline(texto).map((p, i) =>
    p.tipo === 'negrito' ? (
      <strong key={i} className="font-semibold text-ink-50">
        {p.texto}
      </strong>
    ) : p.tipo === 'destaque' ? (
      <mark key={i} className="rounded-sm bg-lime/25 px-0.5 text-ink-50">
        {p.texto}
      </mark>
    ) : (
      <span key={i}>{p.texto}</span>
    )
  );
}

// Anotação formatada para leitura (sem HTML cru: tudo vira elementos React)
export function Leitura({ texto }) {
  const lista = blocos(texto);
  if (!lista.length) return <p className="text-sm text-ink-500">Nada escrito ainda.</p>;
  return (
    <div className="flex flex-col gap-3 text-[15px] leading-relaxed text-ink-200">
      {lista.map((b, i) => {
        if (b.tipo === 'h1')
          return (
            <h3 key={i} className="mt-3 text-xl font-semibold tracking-tight text-ink-50 first:mt-0">
              <Inline texto={b.texto} />
            </h3>
          );
        if (b.tipo === 'h2')
          return (
            <h4 key={i} className="mt-2 text-base font-semibold text-ink-50 first:mt-0">
              <Inline texto={b.texto} />
            </h4>
          );
        if (b.tipo === 'ul' || b.tipo === 'ol') {
          const Lista = b.tipo;
          return (
            <Lista key={i} className={`flex flex-col gap-1 pl-5 ${b.tipo === 'ul' ? 'list-disc' : 'list-decimal'} marker:text-ink-500`}>
              {b.itens.map((it, j) => (
                <li key={j}>
                  <Inline texto={it} />
                </li>
              ))}
            </Lista>
          );
        }
        return (
          <p key={i}>
            {b.linhas.map((l, j) => (
              <span key={j}>
                {j > 0 && <br />}
                <Inline texto={l} />
              </span>
            ))}
          </p>
        );
      })}
    </div>
  );
}
