// Invia il promemoria del mattino di Voce in onda a tutti i telefoni registrati.
// Le iscrizioni e la chiave privata arrivano dai segreti del repository, mai dal codice.
import webpush from 'web-push';

const subs = JSON.parse(process.env.PUSH_SUBS || '[]');
const hour = Number(process.env.NOTIFY_HOUR || 9);
const force = process.env.FORCE === 'true';
const sched = process.env.SCHEDULE || '';

// Due orari programmati (estate e inverno): parte solo quello che corrisponde all'ora italiana scelta.
if (!force && sched) {
  const utcHour = Number(sched.split(' ')[1]);
  const romeNow = new Date(new Date().toLocaleString('en-US', { timeZone: 'Europe/Rome' }));
  const offset = Math.round((romeNow - new Date(new Date().toLocaleString('en-US', { timeZone: 'UTC' }))) / 3600000);
  if (utcHour !== ((hour - offset + 24) % 24)) { console.log(`Salto: questo orario è per l'altra stagione (offset ${offset}).`); process.exit(0); }
}
if (!subs.length) { console.log('Nessun telefono registrato.'); process.exit(0); }

webpush.setVapidDetails('https://github.com/silvestrimushrooms/voce-in-onda', process.env.VAPID_PUBLIC, process.env.VAPID_PRIVATE);
const lines = ['Buongiorno! Riscaldamento, lettura e la tua canzone: tocca e parti.', 'La tua voce si sveglia con te: 10 minuti e sei in onda.', 'Buongiorno! Oggi che voto prendi? Tocca e scoprilo.'];
const body = lines[new Date().getDate() % lines.length];
let ok = 0;
for (const s of subs) {
  try { await webpush.sendNotification(s, JSON.stringify({ title: 'Voce in onda', body }), { TTL: 3600 }); ok++; }
  catch (e) { console.log('Invio non riuscito:', e.statusCode || '', (e.body || e.message || '').toString().slice(0, 120)); }
}
console.log(`Promemoria inviati: ${ok} su ${subs.length}.`);
if (ok === 0) process.exit(1);
