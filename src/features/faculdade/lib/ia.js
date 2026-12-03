// Estudar com IA sem API: o app monta o pedido (prompt), o estudante leva para a IA que já usa
// (ChatGPT, Claude, Gemini...) e cola a resposta de volta, que vira etapas ou flashcards.
// Nada aqui chama serviço externo.

import { textoPuro } from '@/features/faculdade/lib/texto';

export const NIVEIS = [
  { valor: 'iniciante', nome: 'Iniciante (do zero)' },
  { valor: 'basico', nome: 'Já sei o básico' },
  { valor: 'intermediario', nome: 'Intermediário' },
  { valor: 'avancado', nome: 'Avançado' },
];

export const IAS = [
  { nome: 'ChatGPT', url: 'https://chatgpt.com/' },
  { nome: 'Claude', url: 'https://claude.ai/new' },
  { nome: 'Gemini', url: 'https://gemini.google.com/app' },
];

const linhas = (...partes) => partes.filter((p) => p !== null && p !== undefined && p !== false && p !== '').join('\n');

// 1. Plano de estudo -> volta pelo "Colar plano" (uma etapa por linha)
export function pedidoPlano({ tema, nivel, horas, prazo, objetivo, jaFeito = [] }) {
  const nomeNivel = NIVEIS.find((n) => n.valor === nivel)?.nome;
  return linhas(
    `Quero aprender: ${tema}.`,
    nomeNivel && `Meu nível hoje: ${nomeNivel.toLowerCase()}.`,
    horas && `Tenho cerca de ${horas} horas por semana para estudar.`,
    prazo && `Quero terminar até ${prazo}.`,
    objetivo && `Meu objetivo: ${objetivo}.`,
    jaFeito.length > 0 && `Já estudei: ${jaFeito.join('; ')}.`,
    '',
    'Monte um plano de estudo em etapas curtas e em ordem, cada uma cabendo em uma ou duas sessões de estudo.',
    'Inclua etapas de prática (exercícios ou pequenos projetos), não só teoria.',
    '',
    'Formato da resposta, obrigatório:',
    '- Uma etapa por linha, numerada (1., 2., 3., ...).',
    '- Cada linha com um título curto e objetivo, no máximo 80 caracteres.',
    '- Sem introdução, sem conclusão, sem subitens e sem linhas em branco entre as etapas.',
  );
}

// 2. Flashcards a partir de uma anotação -> volta pelo "Colar flashcards"
export function pedidoFlashcards({ tema, titulo, conteudo, quantidade }) {
  return linhas(
    `Estou estudando ${tema}. Abaixo estão minhas anotações${titulo ? ` sobre "${titulo}"` : ''}.`,
    `Crie ${quantidade || 'de 8 a 15'} flashcards para revisão espaçada, cobrindo os pontos mais importantes.`,
    'Perguntas diretas, uma ideia por cartão; respostas curtas (no máximo 2 frases).',
    '',
    'Formato da resposta, obrigatório:',
    '- Um cartão por linha, no formato: pergunta | resposta',
    '- Use o caractere | só uma vez por linha, para separar pergunta e resposta.',
    '- Sem numeração, sem introdução e sem conclusão.',
    '',
    '--- ANOTAÇÕES ---',
    textoPuro(conteudo || '').trim() || '(sem texto)',
    '--- FIM ---',
  );
}

// 4. "Me explica de novo" quando erra um cartão (resposta fica na conversa)
export function pedidoExplicacao({ tema, frente, verso }) {
  return linhas(
    tema && `Estou estudando ${tema}.`,
    `Errei este flashcard na revisão:`,
    `Pergunta: ${frente}`,
    `Resposta: ${verso}`,
    '',
    'Explique esse conceito de outro jeito, com palavras simples e um exemplo concreto.',
    'Depois me faça uma pergunta parecida para eu testar se entendi, e espere minha resposta antes de corrigir.',
  );
}

// 5. Quiz sobre as etapas já concluídas (resposta fica na conversa)
export function pedidoQuiz({ tema, etapas }) {
  return linhas(
    `Estou estudando ${tema} e já concluí estas etapas:`,
    ...etapas.map((e) => `- ${e}`),
    '',
    'Faça um quiz de 10 perguntas sobre esse conteúdo, misturando perguntas conceituais e práticas.',
    'Mostre uma pergunta por vez e espere minha resposta. Depois de cada resposta, diga se acertei e explique em poucas linhas.',
    'No final, diga quais etapas eu devo revisar.',
  );
}

// Lê a resposta da IA em cartões. Aceita "pergunta | resposta", "pergunta;; resposta" ou pares "P: ... / R: ...".
export function cartoesDoTexto(texto) {
  const limpar = (s) =>
    s
      .replace(/^\s*(?:[-*•]|\d+[.)])\s*/, '')
      .replace(/\*\*/g, '')
      .trim();
  const cartoes = [];
  let pendente = null;
  texto.split('\n').forEach((bruta) => {
    const l = bruta.trim();
    if (!l || /^\|?\s*-{3,}/.test(l)) return;
    // Tabela markdown: | pergunta | resposta |
    const tabela = l.startsWith('|') && l.endsWith('|') ? l.slice(1, -1) : null;
    const sep = (tabela ?? l).includes('|') ? '|' : l.includes(';;') ? ';;' : null;
    if (sep) {
      const [f, ...resto] = (tabela ?? l).split(sep);
      const frente = limpar(f);
      const verso = limpar(resto.join(sep));
      if (frente && verso && !/^pergunta$/i.test(frente)) cartoes.push({ frente, verso });
      pendente = null;
      return;
    }
    const p = l.match(/^(?:[-*•]\s*)?(?:\*\*)?(?:p|pergunta|q|frente)(?:\*\*)?\s*[:.-]\s*(.+)$/i);
    const r = l.match(/^(?:[-*•]\s*)?(?:\*\*)?(?:r|resposta|a|verso)(?:\*\*)?\s*[:.-]\s*(.+)$/i);
    if (p) pendente = limpar(p[1]);
    else if (r && pendente) {
      cartoes.push({ frente: pendente, verso: limpar(r[1]) });
      pendente = null;
    }
  });
  return cartoes;
}

export async function copiar(texto) {
  try {
    await navigator.clipboard.writeText(texto);
    return true;
  } catch {
    // Navegadores sem permissão de área de transferência
    const t = document.createElement('textarea');
    t.value = texto;
    t.style.position = 'fixed';
    t.style.opacity = '0';
    document.body.appendChild(t);
    t.select();
    const ok = document.execCommand('copy');
    t.remove();
    return ok;
  }
}
