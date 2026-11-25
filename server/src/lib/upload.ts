/**
 * File validation for uploaded attachments (PDF only).
 * Checks, in order: extension, declared MIME type, size, magic bytes,
 * PDF structure, and dangerous active content (JavaScript, launch actions,
 * embedded files). Files are later stored under a random name outside the
 * web root and only ever served as a download.
 */
export const MAX_UPLOAD = 5 * 1024 * 1024

const DANGEROUS = [/\/JavaScript\b/, /\/JS\b/, /\/Launch\b/, /\/EmbeddedFiles?\b/, /\/RichMedia\b/, /\/XFA\b/, /\/SubmitForm\b/]

/** Returns a Turkish error message, or null if the file is acceptable */
export function inspectPdf(buf: Buffer, originalName: string, mimetype: string): string | null {
  if (!/\.pdf$/i.test(originalName)) return 'Yalnızca .pdf uzantılı dosya yüklenebilir.'
  // Double extensions such as "rapor.exe.pdf" are a classic trick
  if (/\.(exe|dll|js|mjs|bat|cmd|sh|ps1|vbs|scr|jar|html?|svg|php)\./i.test(originalName)) return 'Dosya adı izin verilmeyen bir uzantı içeriyor.'
  if (mimetype !== 'application/pdf') return 'Dosya türü PDF değil.'
  if (buf.length < 64) return 'Dosya boş veya bozuk görünüyor.'
  if (buf.length > MAX_UPLOAD) return 'Dosya boyutu en fazla 5 MB olabilir.'
  if (buf.subarray(0, 5).toString('latin1') !== '%PDF-') return 'Dosya içeriği geçerli bir PDF değil (imza kontrolü başarısız).'
  if (!buf.subarray(Math.max(0, buf.length - 1024)).toString('latin1').includes('%%EOF')) return 'PDF dosyası eksik veya bozuk.'
  const body = buf.toString('latin1')
  if (DANGEROUS.some((re) => re.test(body))) return 'PDF etkin içerik (JavaScript, gömülü dosya vb.) barındırdığı için kabul edilmedi.'
  return null
}
