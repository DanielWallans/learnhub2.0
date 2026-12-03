import { supabase } from '@/lib/supabase';

// Anexos das anotações no Supabase Storage (bucket privado "anexos").
// Cada arquivo fica em <uid>/<id da anotação>/<arquivo>; as políticas do bucket
// só deixam cada pessoa mexer na própria pasta (ver supabase/schema.sql).

const BUCKET = 'anexos';
export const LIMITE_MB = 20;
export const ACEITOS = 'image/*,application/pdf';

const nomeSeguro = (nome) =>
  nome
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^\w.-]+/g, '_')
    .slice(-80);

export async function enviarAnexo(uid, anotacaoId, arquivo) {
  if (arquivo.size > LIMITE_MB * 1024 * 1024) throw new Error(`"${arquivo.name}" passa de ${LIMITE_MB} MB.`);
  if (!/^image\/|^application\/pdf$/.test(arquivo.type)) throw new Error(`"${arquivo.name}" não é imagem nem PDF.`);
  const caminho = `${uid}/${anotacaoId}/${Date.now()}-${nomeSeguro(arquivo.name)}`;
  const { error } = await supabase.storage.from(BUCKET).upload(caminho, arquivo, { contentType: arquivo.type, upsert: false });
  if (error) throw error;
  return { nome: arquivo.name, caminho, tipo: arquivo.type, tamanho: arquivo.size };
}

// Links temporários (1 hora), já que o bucket é privado: { caminho: url }
export async function linksDosAnexos(caminhos) {
  if (!caminhos.length) return {};
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrls(caminhos, 3600);
  if (error) throw error;
  return Object.fromEntries((data || []).filter((d) => d.signedUrl).map((d) => [d.path, d.signedUrl]));
}

export async function removerAnexos(caminhos) {
  if (!caminhos.length) return;
  const { error } = await supabase.storage.from(BUCKET).remove(caminhos);
  if (error) console.error('Erro ao remover anexos:', error);
}

// Apaga os arquivos só depois que o "Desfazer" do aviso expira; devolve a função que cancela
export function removerDepois(caminhos, ms = 8000) {
  if (!caminhos.length) return () => {};
  const t = setTimeout(() => removerAnexos(caminhos), ms);
  return () => clearTimeout(t);
}
