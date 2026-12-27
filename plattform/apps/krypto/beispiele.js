// Eigene Texte. Die Geheimtexte entstehen aus ihnen, damit nichts von Hand abgetippt ist.
import { vigenere, caesar, ersetze } from './modell.js';
const LANG = 'Im Schulgarten steht ein alter Apfelbaum. Jedes Jahr im Herbst sammeln die Kinder der fünften Klasse die Äpfel ein und bringen sie in die Küche. Dort werden die Äpfel gewaschen, geschnitten und zu Kompott gekocht. Der ganze Flur riecht dann nach Zimt und warmen Äpfeln. Wer beim Sammeln hilft, bekommt später eine große Schüssel. Die Kerne werden aufgehoben und im Frühling wieder in die Erde gesteckt, denn irgendwann soll neben dem alten Baum ein neuer stehen.';
export const BEISPIELE = [
  { titel: 'Cäsar: eine Nachricht verschieben', stand: { offen: 'caesar', caesar: { ent: false, text: 'Treffen um acht am Spielplatz', schluessel: '3' } } },
  { titel: 'Vigenère: Schlüsselwort', stand: { offen: 'vigenere', vigenere: { ent: false, text: 'Der Schatz liegt unter der Eiche', schluessel: 'TOR' } } },
  { titel: 'Gartenzaun mit drei Zeilen', stand: { offen: 'zaun', zaun: { ent: false, text: 'Morgen fällt die erste Stunde aus', schluessel: '3' } } },
  { titel: 'Spalten vertauschen', stand: { offen: 'spalten', spalten: { ent: false, text: 'Der Schlüssel liegt unter der Matte', schluessel: 'KATZE', fuell: true } } },
  { titel: 'Mini-AES: gleiche Blöcke', stand: { offen: 'aes', aes: { ent: false, text: '7E 7E 7E 41 41 7E', schluessel: 'A5', modus: 'ECB', iv: '3C' } } },
  { titel: 'RSA: das Wort INFO', stand: { offen: 'rsa', rsa: { p: '3', q: '11', e: '3', ent: false, text: 'INFO', code: 'abc' } } },
  { titel: 'Diffie-Hellman mit kleinen Zahlen', stand: { offen: 'dh', dh: { p: '23', g: '5', a: '6', b: '15' } } },
  { titel: 'Signatur: eine Überweisung', stand: { offen: 'signatur', signatur: { text: 'Bitte überweise 50 Euro an Mia.', p: '61', q: '53', e: '17', angekommen: '', signatur: '' } } },
  { titel: 'Hashwerte: ein Zeichen Unterschied', stand: { offen: 'hash', hash: { text: 'Ich habe die Hausaufgaben gemacht.', text2: 'Ich habe die Hausaufgaben gemacht!', salz: '' } } },
  { titel: 'Knacken: Cäsar', stand: { offen: 'knacken', knacken: { text: caesar('Der Bus kommt heute zehn Minuten später, wir treffen uns an der Ecke.', 11), art: 'caesar', schluessel: '0', laenge: 3, tausch: {} } } },
  { titel: 'Knacken: Geheimalphabet', stand: { offen: 'knacken', knacken: { text: ersetze(LANG, 'Regenbogen'), art: 'ersetzung', schluessel: '', laenge: 3, tausch: {} } } },
  { titel: 'Knacken: Vigenère', stand: { offen: 'knacken', knacken: { text: vigenere(LANG, 'BIRNE'), art: 'vigenere', schluessel: '', laenge: 3, tausch: {} } } },
];
