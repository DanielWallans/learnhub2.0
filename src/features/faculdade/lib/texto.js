// Formato das anotações: texto simples com poucas marcações
//   # Título   ## Subtítulo   - item   1. item   **negrito**   ==destaque==
// Assim o conteúdo continua legível em qualquer lugar e a busca funciona no texto puro.

export const TIPOS_ANOTACAO = [
  { valor: 'aula', nome: 'Aula' },
  { valor: 'resumo', nome: 'Resumo' },
];

// Sem marcações, para busca e prévia
export function textoPuro(md = '') {
  return String(md)
    .replace(/^\s*#{1,3}\s+/gm, '')
    .replace(/^\s*(?:[-*]|\d+\.)\s+/gm, '')
    .replace(/\*\*(.+?)\*\*/g, '$1')
    .replace(/==(.+?)==/g, '$1');
}

export const normalizar = (s = '') =>
  String(s)
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();

// Trecho em volta da primeira ocorrência (ou o começo do texto)
export function trecho(md, busca = '', tamanho = 110) {
  const puro = textoPuro(md).replace(/\s+/g, ' ').trim();
  if (!puro) return '';
  const i = busca ? normalizar(puro).indexOf(normalizar(busca)) : -1;
  if (i < 0) return puro.length > tamanho ? `${puro.slice(0, tamanho).trimEnd()}…` : puro;
  const ini = Math.max(0, i - Math.floor(tamanho / 3));
  const fim = Math.min(puro.length, ini + tamanho);
  return `${ini > 0 ? '…' : ''}${puro.slice(ini, fim).trim()}${fim < puro.length ? '…' : ''}`;
}

// Divide o texto em blocos para a leitura formatada
export function blocos(md = '') {
  const linhas = String(md).replace(/\r\n/g, '\n').split('\n');
  const saida = [];
  let paragrafo = [];
  const fecharParagrafo = () => {
    if (paragrafo.length) saida.push({ tipo: 'p', linhas: paragrafo });
    paragrafo = [];
  };
  for (const linha of linhas) {
    const t = linha.trim();
    const h = /^(#{1,3})\s+(.*)$/.exec(t);
    const ul = /^[-*]\s+(.*)$/.exec(t);
    const ol = /^\d+\.\s+(.*)$/.exec(t);
    if (!t) {
      fecharParagrafo();
    } else if (h) {
      fecharParagrafo();
      saida.push({ tipo: h[1].length === 1 ? 'h1' : 'h2', texto: h[2] });
    } else if (ul || ol) {
      fecharParagrafo();
      const tipo = ul ? 'ul' : 'ol';
      const ultimo = saida[saida.length - 1];
      if (ultimo && ultimo.tipo === tipo) ultimo.itens.push((ul || ol)[1]);
      else saida.push({ tipo, itens: [(ul || ol)[1]] });
    } else {
      paragrafo.push(t);
    }
  }
  fecharParagrafo();
  return saida;
}

// Partes de uma linha: [{ tipo: 'texto'|'negrito'|'destaque', texto }]
export function trechosInline(linha = '') {
  return String(linha)
    .split(/(\*\*[^*]+?\*\*|==[^=]+?==)/g)
    .filter(Boolean)
    .map((p) =>
      p.startsWith('**') && p.endsWith('**') && p.length > 4
        ? { tipo: 'negrito', texto: p.slice(2, -2) }
        : p.startsWith('==') && p.endsWith('==') && p.length > 4
          ? { tipo: 'destaque', texto: p.slice(2, -2) }
          : { tipo: 'texto', texto: p }
    );
}

/* ---------- Edição: funções puras sobre (texto, início, fim da seleção) ---------- */

// Envolve a seleção com a marcação (ou tira, se já estiver envolvida)
export function alternarMarca(texto, ini, fim, marca) {
  const antes = texto.slice(0, ini);
  const sel = texto.slice(ini, fim);
  const depois = texto.slice(fim);
  const n = marca.length;
  if (antes.endsWith(marca) && depois.startsWith(marca)) {
    return { texto: antes.slice(0, -n) + sel + depois.slice(n), ini: ini - n, fim: fim - n };
  }
  if (sel.length > 2 * n && sel.startsWith(marca) && sel.endsWith(marca)) {
    const dentro = sel.slice(n, -n);
    return { texto: antes + dentro + depois, ini, fim: ini + dentro.length };
  }
  return { texto: antes + marca + sel + marca + depois, ini: ini + n, fim: fim + n };
}

// Aplica um prefixo de linha (título, lista) em todas as linhas da seleção; tira se todas já tiverem
export function alternarPrefixo(texto, ini, fim, tipo) {
  const inicioLinha = texto.lastIndexOf('\n', ini - 1) + 1;
  let fimLinha = texto.indexOf('\n', fim > ini && texto[fim - 1] === '\n' ? fim - 1 : fim);
  if (fimLinha < 0) fimLinha = texto.length;
  const linhas = texto.slice(inicioLinha, fimLinha).split('\n');
  const padroes = { h1: /^#\s+/, h2: /^##\s+/, ul: /^[-*]\s+/, ol: /^\d+\.\s+/ };
  const qualquer = /^(?:#{1,3}\s+|[-*]\s+|\d+\.\s+)/;
  const todas = linhas.every((l) => !l.trim() || padroes[tipo].test(l));
  let n = 0;
  const novas = linhas.map((l) => {
    if (!l.trim() && linhas.length > 1) return l;
    const limpa = l.replace(qualquer, '');
    if (todas) return limpa;
    n += 1;
    const prefixo = tipo === 'h1' ? '# ' : tipo === 'h2' ? '## ' : tipo === 'ul' ? '- ' : `${n}. `;
    return prefixo + limpa;
  });
  const bloco = novas.join('\n');
  const novoTexto = texto.slice(0, inicioLinha) + bloco + texto.slice(fimLinha);
  if (linhas.length === 1) {
    const pos = inicioLinha + bloco.length;
    return { texto: novoTexto, ini: pos, fim: pos };
  }
  return { texto: novoTexto, ini: inicioLinha, fim: inicioLinha + bloco.length };
}

// Enter dentro de uma lista: continua a lista; numa linha de lista vazia, encerra
export function continuarLista(texto, pos) {
  const inicioLinha = texto.lastIndexOf('\n', pos - 1) + 1;
  const linha = texto.slice(inicioLinha, pos);
  const m = /^(\s*)([-*]|\d+\.)\s(.*)$/.exec(linha);
  if (!m) return null;
  if (!m[3].trim()) {
    const novo = texto.slice(0, inicioLinha) + texto.slice(pos);
    return { texto: novo, ini: inicioLinha, fim: inicioLinha };
  }
  const marca = /\d+\./.test(m[2]) ? `${parseInt(m[2], 10) + 1}.` : m[2];
  const inserir = `\n${m[1]}${marca} `;
  return { texto: texto.slice(0, pos) + inserir + texto.slice(pos), ini: pos + inserir.length, fim: pos + inserir.length };
}

export function tamanhoArquivo(bytes) {
  if (!bytes && bytes !== 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / 1024 / 1024).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} MB`;
}
