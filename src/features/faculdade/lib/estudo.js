import { hojeIso } from '@/features/faculdade/lib/constants';

/* ---------- Flashcards: repetição espaçada (SM-2 simplificado) ----------
   intervalo: dias até a próxima revisão; facilidade: multiplicador (começa em 2,5);
   proximaRevisao: "AAAA-MM-DD". Cartão novo não tem proximaRevisao e entra na revisão de hoje. */

export const RESPOSTAS = [
  { valor: 'errei', nome: 'Errei' },
  { valor: 'dificil', nome: 'Difícil' },
  { valor: 'bom', nome: 'Bom' },
  { valor: 'facil', nome: 'Fácil' },
];

const FACILIDADE_INICIAL = 2.5;

export function somarDias(iso, dias) {
  const [a, m, d] = iso.split('-').map(Number);
  const dt = new Date(a, m - 1, d + dias);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
}

export function revisar(cartao, resposta, hoje = hojeIso()) {
  const int = Number(cartao.intervalo) || 0;
  let fac = Number(cartao.facilidade) || FACILIDADE_INICIAL;
  let novo;
  if (resposta === 'errei') {
    novo = 0;
    fac -= 0.2;
  } else if (resposta === 'dificil') {
    novo = Math.max(1, Math.round(int * 1.2));
    fac -= 0.15;
  } else if (resposta === 'bom') {
    novo = int === 0 ? 1 : int === 1 ? 3 : Math.round(int * fac);
  } else {
    novo = int === 0 ? 4 : Math.round(int * fac * 1.3);
    fac += 0.15;
  }
  fac = Math.min(3.5, Math.max(1.3, fac));
  return { intervalo: novo, facilidade: Math.round(fac * 100) / 100, proximaRevisao: somarDias(hoje, novo) };
}

export const paraRevisar = (c, hoje = hojeIso()) => !c.proximaRevisao || c.proximaRevisao <= hoje;

export function rotuloIntervalo(dias) {
  if (dias === 0) return 'hoje';
  if (dias === 1) return '1 dia';
  if (dias < 30) return `${dias} dias`;
  const meses = Math.round(dias / 30);
  return meses === 1 ? '1 mês' : `${meses} meses`;
}

/* ---------- Pomodoro e horas estudadas ---------- */

// Segunda-feira da semana de uma data (AAAA-MM-DD)
export function inicioDaSemana(data = new Date()) {
  const d = new Date(data.getFullYear(), data.getMonth(), data.getDate());
  const dia = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - dia);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export const dataLocal = (iso) => {
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export function horasTexto(minutos) {
  const m = Math.round(minutos || 0);
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  return m % 60 ? `${h}h${String(m % 60).padStart(2, '0')}` : `${h}h`;
}

// Minutos por matéria (id ou '' para sem matéria), só das sessões a partir de "desde" (AAAA-MM-DD)
export function minutosPorMateria(sessoes, desde = null) {
  const mapa = {};
  sessoes.forEach((s) => {
    if (!s.inicio || (desde && dataLocal(s.inicio) < desde)) return;
    const k = s.materiaId || '';
    mapa[k] = (mapa[k] || 0) + (Number(s.minutos) || 0);
  });
  return mapa;
}

// Total de cada uma das últimas N semanas, da mais antiga para a atual
export function minutosPorSemana(sessoes, semanas = 6, agora = new Date()) {
  const atual = inicioDaSemana(agora);
  const inicios = Array.from({ length: semanas }, (_, i) => somarDias(atual, -7 * (semanas - 1 - i)));
  const totais = inicios.map(() => 0);
  sessoes.forEach((s) => {
    if (!s.inicio) return;
    const sem = inicioDaSemana(new Date(s.inicio));
    const i = inicios.indexOf(sem);
    if (i >= 0) totais[i] += Number(s.minutos) || 0;
  });
  return inicios.map((inicio, i) => ({ inicio, minutos: totais[i] }));
}

/* ---------- Metas e sequência ---------- */

// Dias seguidos com alguma sessão de estudo. Se hoje ainda não teve sessão, a sequência de ontem continua valendo.
export function sequenciaDias(sessoes, hoje = hojeIso()) {
  const dias = new Set(sessoes.filter((s) => s.inicio && Number(s.minutos) > 0).map((s) => dataLocal(s.inicio)));
  const estudouHoje = dias.has(hoje);
  let dia = estudouHoje ? hoje : somarDias(hoje, -1);
  let atual = 0;
  while (dias.has(dia)) {
    atual += 1;
    dia = somarDias(dia, -1);
  }
  // Maior sequência já feita
  const ordenados = [...dias].sort();
  let recorde = 0;
  let corrida = 0;
  ordenados.forEach((d, i) => {
    corrida = i > 0 && somarDias(ordenados[i - 1], 1) === d ? corrida + 1 : 1;
    recorde = Math.max(recorde, corrida);
  });
  return { atual, estudouHoje, recorde };
}

// Minutos de um item na semana atual (segunda a domingo)
export const minutosNaSemana = (sessoes, materiaId, agora = new Date()) => minutosPorMateria(sessoes, inicioDaSemana(agora))[materiaId] || 0;
