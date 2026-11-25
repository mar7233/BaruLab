/**
 * E-mail sending.
 *  - SMTP_URL set  → real e-mails (nodemailer)
 *  - MAIL_MODE=log → the message is printed to the server log (development, or an
 *    explicitly marked demo deployment). Production without either refuses to send.
 */
import nodemailer from 'nodemailer'
import { config, isProd } from '../config.js'

const mode = config.MAIL_MODE ?? (config.SMTP_URL ? 'smtp' : isProd ? 'none' : 'log')
const transport = mode === 'smtp' && config.SMTP_URL ? nodemailer.createTransport(config.SMTP_URL) : null
if (isProd && mode === 'log') console.warn('UYARI: MAIL_MODE=log — e-postalar gönderilmiyor, sunucu kaydına yazılıyor (yalnızca demo için).')

export async function sendMail(to: string, subject: string, text: string) {
  if (transport) {
    await transport.sendMail({ from: config.MAIL_FROM, to, subject, text })
    return
  }
  if (mode !== 'log') throw new Error('E-posta yapılandırılmamış: SMTP_URL veya MAIL_MODE=log gerekli')
  console.log(`\n──── E-posta (${isProd ? 'DEMO — gönderilmedi' : 'geliştirme modu'}) ────\nKime: ${to}\nKonu: ${subject}\n\n${text}\n───────────────────────────────────\n`)
}

export const link = (path: string) => new URL(path, config.APP_ORIGIN).toString()
