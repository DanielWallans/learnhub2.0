import { useEffect, useState } from 'react';
import { collection, onSnapshot, query, where } from '@/lib/db';
import { db } from '@/lib/db';

// Registros do usuário numa tabela, em tempo real: { itens, carregando, erro }
export function useColecao(nome, uid) {
  const [estado, setEstado] = useState({ itens: [], carregando: true, erro: null });

  useEffect(() => {
    if (!uid) return undefined;
    setEstado((s) => ({ ...s, carregando: true }));
    return onSnapshot(
      query(collection(db, nome), where('userId', '==', uid)),
      (snap) => setEstado({ itens: snap.docs.map((d) => ({ id: d.id, ...d.data() })), carregando: false, erro: null }),
      (erro) => {
        console.error(`Erro ao carregar ${nome}:`, erro);
        setEstado((s) => ({ ...s, carregando: false, erro }));
      }
    );
  }, [nome, uid]);

  return estado;
}
