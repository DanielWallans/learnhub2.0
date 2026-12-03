import { useEffect, useRef } from 'react';
import { COL } from '@/lib/collections';
import { useStudent } from '@/context/StudentContext';
import { useColecao } from '@/features/faculdade/lib/useColecao';
import { useAvisos } from '@/features/faculdade/components/Lembretes';
import { avisar, avisosPendentes, marcarAvisado, quandoLembrete } from '@/features/faculdade/lib/lembretes';

// Fica montado no app todo: quando os avisos estão ativos, confere os lembretes a cada 30 segundos
export function AvisosLembretes() {
  const { user } = useStudent();
  const { ativo } = useAvisos();
  const { itens } = useColecao(COL.lembretes, ativo ? user?.uid : null);
  const lembretes = useRef(itens);
  lembretes.current = itens;

  useEffect(() => {
    if (!ativo) return undefined;
    const conferir = () => {
      avisosPendentes(lembretes.current).forEach((m) => {
        marcarAvisado(m.chave);
        const quando = quandoLembrete(m.lembrete);
        avisar(m.lembrete.titulo, quando.charAt(0).toUpperCase() + quando.slice(1), m.chave);
      });
    };
    conferir();
    const id = setInterval(conferir, 30000);
    return () => clearInterval(id);
  }, [ativo, itens]);

  return null;
}
