import { contagemRegressiva, diasAte } from '@/features/faculdade/lib/constants';

// Lembretes criados pelo estudante. "dataHora" é "AAAA-MM-DDTHH:MM" ou só "AAAA-MM-DD"
// (sem hora, o aviso do navegador sai às 8h). "antecedencias" são os dias antes em que avisar.

export const ANTECEDENCIAS = [
  { valor: 0, nome: 'No dia' },
  { valor: 1, nome: '1 dia antes' },
  { valor: 2, nome: '2 dias antes' },
  { valor: 3, nome: '3 dias antes' },
  { valor: 7, nome: '1 semana antes' },
];
export const nomeAntecedencia = (d) => ANTECEDENCIAS.find((a) => a.valor === d)?.nome || `${d} dias antes`;

export const LEMBRETE_VAZIO = { titulo: '', data: '', hora: '', materiaId: '', avaliacaoId: '', antecedencias: [] };

export const dataDe = (l) => (l.dataHora || '').slice(0, 10);
export const horaDe = (l) => (l.dataHora || '').slice(11, 16);
export const juntarDataHora = (data, hora) => (data ? (hora ? `${data}T${hora}` : data) : '');

// Momento do lembrete como Date local (sem hora: 8h, só para os avisos)
export function momento(l) {
  const data = dataDe(l);
  if (!data) return null;
  const [a, m, d] = data.split('-').map(Number);
  const [h, min] = (horaDe(l) || '08:00').split(':').map(Number);
  return new Date(a, m - 1, d, h, min);
}

// Quando avisar: um horário por antecedência escolhida
export function momentosDeAviso(l) {
  const base = momento(l);
  if (!base) return [];
  return (l.antecedencias || []).map((d) => {
    const t = new Date(base);
    t.setDate(t.getDate() - d);
    return { dias: d, quando: t, chave: `${l.id}|${l.dataHora}|${d}` };
  });
}

export const ordenarLembretes = (a, b) => (a.concluido ? 1 : 0) - (b.concluido ? 1 : 0) || (a.dataHora || '9999').localeCompare(b.dataHora || '9999');

export function quandoLembrete(l) {
  const data = dataDe(l);
  if (!data) return 'sem data';
  const hora = horaDe(l);
  return hora ? `${contagemRegressiva(data)} às ${hora}` : contagemRegressiva(data);
}

export const lembreteNosProximos = (l, dias = 7) => {
  if (l.concluido) return false;
  const d = diasAte(dataDe(l));
  return d !== null && d >= 0 && d <= dias;
};

/* ---------- Avisos do navegador (Notification API) ---------- */

const CHAVE_ATIVO = 'learnhub:avisos';
const CHAVE_AVISADOS = 'learnhub:avisados';

export const avisosSuportados = () => typeof window !== 'undefined' && 'Notification' in window;
export const avisosAtivos = () => avisosSuportados() && Notification.permission === 'granted' && localStorage.getItem(CHAVE_ATIVO) === '1';

// Pede a permissão só quando o estudante clica em ativar
export async function ativarAvisos() {
  if (!avisosSuportados()) return 'indisponivel';
  const p = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
  if (p === 'granted') localStorage.setItem(CHAVE_ATIVO, '1');
  window.dispatchEvent(new Event('learnhub:avisos'));
  return p;
}

export function desativarAvisos() {
  localStorage.removeItem(CHAVE_ATIVO);
  window.dispatchEvent(new Event('learnhub:avisos'));
}

export function avisar(titulo, corpo, tag) {
  if (!avisosAtivos()) return;
  try {
    // eslint-disable-next-line no-new
    new Notification(titulo, { body: corpo, tag, icon: '/favicon.ico' });
  } catch (err) {
    console.error('Aviso do navegador falhou:', err);
  }
}

export function jaAvisado(chave) {
  try {
    return (JSON.parse(localStorage.getItem(CHAVE_AVISADOS)) || []).includes(chave);
  } catch {
    return false;
  }
}

export function marcarAvisado(chave) {
  let lista = [];
  try {
    lista = JSON.parse(localStorage.getItem(CHAVE_AVISADOS)) || [];
  } catch {
    lista = [];
  }
  localStorage.setItem(CHAVE_AVISADOS, JSON.stringify([...lista, chave].slice(-400)));
}

// Avisos que já deveriam ter saído: valem até o fim do próprio dia (ou 6 horas, o que for maior),
// assim quem abre o app à tarde ainda recebe o aviso das 8h, sem acumular avisos velhos
export function avisosPendentes(lembretes, agora = new Date()) {
  const janela = 6 * 60 * 60 * 1000;
  const mesmoDia = (a, b) => a.toDateString() === b.toDateString();
  return lembretes
    .filter((l) => !l.concluido)
    .flatMap((l) => momentosDeAviso(l).map((m) => ({ ...m, lembrete: l })))
    .filter((m) => agora >= m.quando && (agora - m.quando < janela || mesmoDia(agora, m.quando)) && !jaAvisado(m.chave));
}
