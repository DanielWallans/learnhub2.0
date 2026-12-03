import { numeroOuNulo } from '@/features/faculdade/lib/constants';
import { normalizar } from '@/features/faculdade/lib/texto';

// Notas, médias e faltas. Tudo parte do que o estudante cadastrou:
// a média de aprovação, a fórmula (ou os pesos) e o limite de faltas são dele.

export const fmt = (n, casas = 2) =>
  n === null || n === undefined || !Number.isFinite(n) ? '—' : Number(n).toLocaleString('pt-BR', { maximumFractionDigits: casas });

export const notaDe = (a) => (a.status === 'corrigida' ? numeroOuNulo(a.nota) : null);

/* ---------- Fórmula livre ----------
   Aceita números, + - * / e parênteses. As avaliações entram pelo título:
   P1, T2... direto, ou entre colchetes quando têm espaço: [Trabalho em grupo]. */

function tokens(texto) {
  const lista = [];
  let i = 0;
  const s = String(texto);
  while (i < s.length) {
    const c = s[i];
    if (/\s/.test(c)) {
      i += 1;
    } else if (/[+\-*/()]/.test(c)) {
      lista.push({ t: 'op', v: c });
      i += 1;
    } else if (/[0-9]/.test(c)) {
      const m = /^\d+(?:[.,]\d+)?/.exec(s.slice(i));
      lista.push({ t: 'num', v: Number(m[0].replace(',', '.')) });
      i += m[0].length;
    } else if (c === '[') {
      const fim = s.indexOf(']', i);
      if (fim < 0) throw new Error('Falta fechar o colchete ]');
      const nome = s.slice(i + 1, fim).trim();
      if (!nome) throw new Error('Colchetes vazios');
      lista.push({ t: 'ref', v: nome });
      i = fim + 1;
    } else {
      const m = /^[A-Za-zÀ-ÿ_][A-Za-zÀ-ÿ0-9_.]*/.exec(s.slice(i));
      if (!m) throw new Error(`Caractere inesperado: ${c}`);
      lista.push({ t: 'ref', v: m[0] });
      i += m[0].length;
    }
  }
  return lista;
}

// Devolve { avaliar(valores), refs } ou lança erro com mensagem em português
export function compilarFormula(texto) {
  const tk = tokens(texto);
  if (!tk.length) throw new Error('A fórmula está vazia');
  let p = 0;
  const refs = new Set();
  const ver = () => tk[p];
  const op = (v) => ver()?.t === 'op' && ver().v === v;

  function primario() {
    const k = ver();
    if (!k) throw new Error('A fórmula termina no meio de uma conta');
    if (op('(')) {
      p += 1;
      const e = soma();
      if (!op(')')) throw new Error('Falta fechar o parêntese )');
      p += 1;
      return e;
    }
    if (op('-')) {
      p += 1;
      const e = primario();
      return (v) => -e(v);
    }
    if (k.t === 'num') {
      p += 1;
      return () => k.v;
    }
    if (k.t === 'ref') {
      p += 1;
      const chave = normalizar(k.v);
      refs.add(chave);
      return (v) => v(chave);
    }
    throw new Error(`"${k.v}" fora do lugar`);
  }
  function produto() {
    let e = primario();
    while (op('*') || op('/')) {
      const o = ver().v;
      p += 1;
      const a = e;
      const b = primario();
      e = o === '*' ? (v) => a(v) * b(v) : (v) => a(v) / b(v);
    }
    return e;
  }
  function soma() {
    let e = produto();
    while (op('+') || op('-')) {
      const o = ver().v;
      p += 1;
      const a = e;
      const b = produto();
      e = o === '+' ? (v) => a(v) + b(v) : (v) => a(v) - b(v);
    }
    return e;
  }

  const raiz = soma();
  if (p < tk.length) throw new Error(`"${tk[p].v}" fora do lugar`);
  return { avaliar: raiz, refs: [...refs] };
}

export function erroDaFormula(texto) {
  if (!String(texto || '').trim()) return null;
  try {
    compilarFormula(texto);
    return null;
  } catch (e) {
    return e.message;
  }
}

// Menor x (o mesmo em todas as avaliações sem nota) que leva f(x) à meta
function menorNotaPara(f, meta) {
  if (f(0) >= meta) return 0;
  let hi = 1;
  while (f(hi) < meta && hi < 1e6) hi *= 2;
  if (f(hi) < meta) return Infinity;
  let lo = 0;
  for (let i = 0; i < 60; i += 1) {
    const mid = (lo + hi) / 2;
    if (f(mid) >= meta) hi = mid;
    else lo = mid;
  }
  return hi;
}

// Escala das notas: a nota máxima mais usada nas avaliações corrigidas (se houver)
function escalaDe(avs) {
  const cont = {};
  avs.forEach((a) => {
    const m = numeroOuNulo(a.notaMaxima);
    if (m !== null && notaDe(a) !== null) cont[m] = (cont[m] || 0) + 1;
  });
  const [melhor] = Object.entries(cont).sort((a, b) => b[1] - a[1]);
  return melhor ? Number(melhor[0]) : null;
}

export const SITUACOES = {
  aprovado: { nome: 'Aprovado', classe: 'bg-lime text-ink-950' },
  garantido: { nome: 'Média garantida', classe: 'bg-lime text-ink-950' },
  na_media: { nome: 'Acima da média', classe: 'bg-lime/15 text-lime' },
  em_risco: { nome: 'Em risco', classe: 'bg-ink-50 text-ink-950' },
  abaixo: {
    nome: 'Abaixo da média',
    classe: 'border border-ink-50 text-ink-50',
  },
};

/* Resultado:
   { modo, meta, atual, precisa, pendentes, corrigidas, situacao, final, erro, faltamNotas } */
export function calcularMedia(materia, avaliacoes) {
  const meta = numeroOuNulo(materia.mediaAprovacao);
  const formula = String(materia.formulaMedia || '').trim();
  const escala = escalaDe(avaliacoes);
  const base = {
    meta,
    escala,
    atual: null,
    precisa: null,
    situacao: null,
    final: false,
    erro: null,
    faltamNotas: [],
    pendentes: [],
    corrigidas: [],
  };

  let r;
  if (formula) {
    let comp;
    try {
      comp = compilarFormula(formula);
    } catch (e) {
      return { ...base, modo: 'formula', erro: e.message };
    }
    const porTitulo = {};
    avaliacoes.forEach((a) => {
      porTitulo[normalizar((a.titulo || '').trim())] = a;
    });
    const desconhecidas = comp.refs.filter((ref) => !porTitulo[ref]);
    if (desconhecidas.length) {
      return {
        ...base,
        modo: 'formula',
        erro: `A fórmula usa ${desconhecidas.map((d) => d.toUpperCase()).join(', ')}, mas não há avaliação com esse título.`,
      };
    }
    const usadas = comp.refs.map((ref) => porTitulo[ref]);
    const pendentes = usadas.filter((a) => notaDe(a) === null);
    const corrigidas = usadas.filter((a) => notaDe(a) !== null);
    const calc = (x) => comp.avaliar((ref) => notaDe(porTitulo[ref]) ?? x);
    const final = pendentes.length === 0;
    const atual = final ? calc(0) : null;
    const precisa = !final && meta !== null ? menorNotaPara(calc, meta) : null;
    r = {
      ...base,
      modo: 'formula',
      atual,
      precisa,
      final,
      pendentes,
      corrigidas,
      faltamNotas: pendentes.map((a) => a.titulo),
    };
  } else {
    const peso = (a) => numeroOuNulo(a.peso) ?? 1;
    const corrigidas = avaliacoes.filter((a) => notaDe(a) !== null && peso(a) > 0);
    const pendentes = avaliacoes.filter((a) => notaDe(a) === null && peso(a) > 0);
    const somaNP = corrigidas.reduce((s, a) => s + notaDe(a) * peso(a), 0);
    const pesoC = corrigidas.reduce((s, a) => s + peso(a), 0);
    const pesoP = pendentes.reduce((s, a) => s + peso(a), 0);
    const atual = pesoC ? somaNP / pesoC : null;
    const final = corrigidas.length > 0 && pendentes.length === 0;
    const precisa = meta !== null && pesoP > 0 ? Math.max(0, (meta * (pesoC + pesoP) - somaNP) / pesoP) : null;
    r = {
      ...base,
      modo: 'ponderada',
      atual,
      precisa,
      final,
      pendentes,
      corrigidas,
    };
  }

  if (meta !== null) {
    if (r.final) r.situacao = r.atual >= meta - 1e-9 ? 'aprovado' : 'abaixo';
    else if (r.precisa !== null && r.precisa <= 1e-9) r.situacao = r.corrigidas.length ? 'garantido' : null;
    else if (r.precisa !== null && (r.precisa === Infinity || (escala !== null && r.precisa > escala + 1e-9))) r.situacao = 'abaixo';
    else if (r.atual !== null) r.situacao = r.atual >= meta ? 'na_media' : 'em_risco';
    else if (r.corrigidas.length) r.situacao = 'em_risco';
  }
  return r;
}

/* ---------- Faltas ---------- */

export const quantidadeDe = (f) => numeroOuNulo(f.quantidade) ?? 1;

export function resumoFaltas(materia, faltas) {
  const usadas = faltas.reduce((s, f) => s + quantidadeDe(f), 0);
  const limite = numeroOuNulo(materia.limiteFaltas);
  const pct = limite ? usadas / limite : null;
  return {
    usadas,
    limite,
    pct,
    restantes: limite !== null ? limite - usadas : null,
    alerta: pct !== null && pct >= 0.75,
    estourou: limite !== null && usadas > limite,
  };
}

/* ---------- Semestre ---------- */

// CR: média das médias ponderada pelos créditos (só matérias com média e créditos)
export function coeficiente(linhas) {
  const validas = linhas.filter((l) => l.media !== null && Number.isFinite(l.media) && l.creditos !== null && l.creditos > 0);
  const creditos = validas.reduce((s, l) => s + l.creditos, 0);
  return {
    cr: creditos ? validas.reduce((s, l) => s + l.media * l.creditos, 0) / creditos : null,
    creditos,
    consideradas: validas.length,
  };
}
