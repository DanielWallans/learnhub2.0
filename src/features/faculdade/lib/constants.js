import { BookOpenCheck, ClipboardList, FileText, Mic, MoreHorizontal } from 'lucide-react';

// Módulo Faculdade. Princípio: o app não traz nada pronto. Matérias, horários, avaliações,
// média de aprovação e limite de faltas são sempre preenchidos pelo próprio estudante;
// aqui ficam só as opções dos campos e os cálculos feitos em cima do que ele digitou.

// Cores que o estudante pode escolher para cada matéria (nenhuma é gravada sem ele escolher)
export const CORES = [
  { valor: 'lime', nome: 'Lima', hex: '#C6F432' },
  { valor: 'sky', nome: 'Céu', hex: '#7DD3FC' },
  { valor: 'violet', nome: 'Violeta', hex: '#C4B5FD' },
  { valor: 'rose', nome: 'Rosa', hex: '#FDA4AF' },
  { valor: 'amber', nome: 'Âmbar', hex: '#FCD34D' },
  { valor: 'emerald', nome: 'Esmeralda', hex: '#6EE7B7' },
  { valor: 'orange', nome: 'Laranja', hex: '#FDBA74' },
  { valor: 'slate', nome: 'Grafite', hex: '#CBD5E1' },
];
const NEUTRA = '#6E6E7A';
export const corHex = (valor) => CORES.find((c) => c.valor === valor)?.hex || NEUTRA;

// Segunda a sábado (getDay(): 1..6)
export const DIAS = [
  { valor: 1, nome: 'Segunda', curto: 'Seg' },
  { valor: 2, nome: 'Terça', curto: 'Ter' },
  { valor: 3, nome: 'Quarta', curto: 'Qua' },
  { valor: 4, nome: 'Quinta', curto: 'Qui' },
  { valor: 5, nome: 'Sexta', curto: 'Sex' },
  { valor: 6, nome: 'Sábado', curto: 'Sáb' },
];
export const dia = (valor) => DIAS.find((d) => d.valor === Number(valor));

export const TIPOS_AVALIACAO = [
  { valor: 'prova', nome: 'Prova', icone: BookOpenCheck },
  { valor: 'trabalho', nome: 'Trabalho', icone: FileText },
  { valor: 'seminario', nome: 'Seminário', icone: Mic },
  { valor: 'lista', nome: 'Lista', icone: ClipboardList },
  { valor: 'outro', nome: 'Outro', icone: MoreHorizontal },
];
export const tipoAvaliacao = (valor) => TIPOS_AVALIACAO.find((t) => t.valor === valor) || TIPOS_AVALIACAO[4];

export const STATUS_AVALIACAO = [
  { valor: 'a_fazer', nome: 'A fazer' },
  { valor: 'entregue', nome: 'Entregue' },
  { valor: 'corrigida', nome: 'Corrigida' },
];
export const statusAvaliacao = (valor) => STATUS_AVALIACAO.find((s) => s.valor === valor) || STATUS_AVALIACAO[0];

// Tipo de cada item: da faculdade ou estudado por conta própria (curso, livro, IA...).
// Itens antigos sem tipo contam como faculdade.
export const TIPOS_MATERIA = [
  { valor: 'faculdade', nome: 'Faculdade' },
  { valor: 'livre', nome: 'Por conta própria' },
];
export const ehLivre = (m) => m?.tipo === 'livre';

export const FONTES = [
  { valor: 'curso', nome: 'Curso online' },
  { valor: 'ia', nome: 'Com IA' },
  { valor: 'livro', nome: 'Livro' },
  { valor: 'videos', nome: 'Vídeos' },
  { valor: 'projeto', nome: 'Projeto prático' },
  { valor: 'outro', nome: 'Outro' },
];
export const fonte = (valor) => FONTES.find((f) => f.valor === valor);

// Etapas (aulas, módulos, capítulos, tópicos) de um estudo por conta própria
export const novaEtapa = (titulo) => ({ id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`, titulo, feita: false });
export function progressoEtapas(m) {
  const etapas = m?.etapas || [];
  const feitas = etapas.filter((e) => e.feita).length;
  return { total: etapas.length, feitas, fracao: etapas.length ? feitas / etapas.length : 0 };
}
// Uma etapa por linha; tira marcadores de lista ("-", "1.", "[ ]") que vêm de planos copiados de uma IA
export const etapasDoTexto = (texto) =>
  texto
    .split('\n')
    .map((l) => l.replace(/^\s*(?:[-*•]|\d+[.)]|\[[ xX]?\])\s*/, '').trim())
    .filter(Boolean);

// Formulários começam vazios: números ficam como texto vazio até o estudante digitar
export const MATERIA_VAZIA = {
  tipo: 'faculdade',
  fonte: '',
  link: '',
  metaHorasSemana: '',
  prazo: '',
  nome: '',
  professor: '',
  sala: '',
  cor: '',
  creditos: '',
  semestre: '',
  horarios: [],
  mediaAprovacao: '',
  formulaMedia: '',
  modoMedia: 'ponderada', // só do formulário: 'formula' quando há fórmula própria
  limiteFaltas: '',
  arquivada: false,
};

export const FALTA_VAZIA = { data: '', quantidade: '', observacao: '' };

export const HORARIO_VAZIO = { diaSemana: '', inicio: '', fim: '', local: '' };

export const AVALIACAO_VAZIA = {
  materiaId: '',
  tipo: 'prova',
  titulo: '',
  data: '',
  hora: '',
  peso: '',
  conteudo: '',
  status: 'a_fazer',
  nota: '',
  notaMaxima: '',
};

// Número digitado ou null (nunca inventa um valor)
export const numeroOuNulo = (v) => {
  if (v === '' || v === null || v === undefined) return null;
  const n = Number(String(v).replace(',', '.'));
  return Number.isFinite(n) ? n : null;
};

/* ---------------- Datas ---------------- */

export const hojeIso = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

// Dias até a data (negativo = já passou); null sem data
export function diasAte(iso) {
  if (!iso) return null;
  const [a, m, d] = iso.split('-').map(Number);
  const alvo = new Date(a, m - 1, d);
  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);
  return Math.round((alvo - hoje) / 86400000);
}

export function contagemRegressiva(iso) {
  const dias = diasAte(iso);
  if (dias === null) return 'sem data';
  if (dias === 0) return 'hoje';
  if (dias === 1) return 'amanhã';
  if (dias === -1) return 'ontem';
  if (dias < 0) return `há ${-dias} dias`;
  return `em ${dias} dias`;
}

export function dataCurta(iso) {
  if (!iso) return '';
  const [a, m, d] = iso.split('-').map(Number);
  return new Date(a, m - 1, d).toLocaleDateString('pt-BR', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: a !== new Date().getFullYear() ? 'numeric' : undefined,
  });
}

/* ---------------- Horários ---------------- */

export const paraMinutos = (hhmm) => {
  if (!hhmm) return null;
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + (m || 0);
};

export const horarioValido = (h) => dia(h.diaSemana) && h.inicio && h.fim && paraMinutos(h.fim) > paraMinutos(h.inicio);

// Todas as aulas (matéria + horário) de matérias ativas, ordenadas por dia e hora
export function aulasDaSemana(materias) {
  return materias
    .filter((m) => !m.arquivada)
    .flatMap((m) => (m.horarios || []).filter(horarioValido).map((h, i) => ({ chave: `${m.id}-${i}`, materia: m, ...h, diaSemana: Number(h.diaSemana) })))
    .sort((a, b) => a.diaSemana - b.diaSemana || paraMinutos(a.inicio) - paraMinutos(b.inicio));
}

// A aula está acontecendo agora?
export function aulaAgora(aula, agora = new Date()) {
  if (agora.getDay() !== aula.diaSemana) return false;
  const min = agora.getHours() * 60 + agora.getMinutes();
  return min >= paraMinutos(aula.inicio) && min < paraMinutos(aula.fim);
}

// Próxima aula de hoje (a que está rolando conta); null se não houver mais aulas hoje
export function proximaAulaHoje(aulas, agora = new Date()) {
  const min = agora.getHours() * 60 + agora.getMinutes();
  return aulas.find((a) => a.diaSemana === agora.getDay() && paraMinutos(a.fim) > min) || null;
}

/* ---------------- Avaliações ---------------- */

// Pendentes primeiro (pela data mais próxima), depois as já entregues/corrigidas
export const ordenarAvaliacoes = (a, b) =>
  (a.status === 'a_fazer' ? 0 : 1) - (b.status === 'a_fazer' ? 0 : 1) ||
  (a.data || '9999').localeCompare(b.data || '9999') ||
  (a.hora || '99').localeCompare(b.hora || '99');

export const semestresDe = (materias) =>
  [...new Set(materias.map((m) => (m.semestre || '').trim()).filter(Boolean))].sort((a, b) => b.localeCompare(a, 'pt-BR', { numeric: true }));
