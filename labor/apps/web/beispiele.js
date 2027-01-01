// Eigene Beispielseiten mit eigenen Zeichnungen
const kopf = (titel, mehr = '') => `<!DOCTYPE html>\n<html lang="de">\n<head>\n  <meta charset="utf-8">\n  <meta name="viewport" content="width=device-width">\n  <title>${titel}</title>\n  <link rel="stylesheet" href="style.css">${mehr}\n</head>\n`;
const HUND = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 200"><rect width="300" height="200" fill="#cdeefb"/><path d="M0 160q150-40 300 0v40H0z" fill="#7fc66b"/><circle cx="250" cy="42" r="22" fill="#ffd23f"/><g transform="translate(140 112) scale(1.5)"><path d="M-34 6h52v34h-10V26h-32v14h-10z" fill="#a5622b"/><path d="M-34 8q-16-4-14-22" stroke="#a5622b" stroke-width="7" fill="none" stroke-linecap="round"/><rect x="6" y="-26" width="38" height="34" rx="12" fill="#a5622b"/><path d="M8-22q-10 6-6 26q12-2 12-24z" fill="#6f3d15"/><circle cx="29" cy="-12" r="3.5"/><circle cx="43" cy="-6" r="4.5"/></g></svg>\n';
export const BEISPIELE = [
  { titel: 'Steckbrief: Text, Bild und Liste', dateien: {
    'index.html': kopf('Mein Hund Bello') + `<body>
  <h1>Mein Hund Bello</h1>
  <img src="hund.svg" alt="Ein brauner Hund auf einer Wiese">
  <p>Bello ist <strong>vier Jahre</strong> alt und wohnt seit dem Sommer bei uns.</p>

  <h2>Das mag er</h2>
  <ul>
    <li>Stöckchen holen</li>
    <li>durch Pfützen laufen</li>
    <li>auf dem Sofa schlafen</li>
  </ul>
</body>
</html>
`, 'style.css': `body {
  max-width: 600px;
  margin: 30px auto;
  padding: 0 20px;
  font-family: sans-serif;
  line-height: 1.5;
}

h1 {
  color: tomato;
}

img {
  width: 100%;
  border-radius: 12px;
}

li {
  margin-bottom: 6px;
}
`, 'hund.svg': HUND } },
  { titel: 'Zwei Seiten mit Menü und Tabelle', dateien: {
    'index.html': kopf('Wandergruppe') + `<body>
  <nav>
    <a href="index.html">Start</a>
    <a href="touren.html">Touren</a>
  </nav>
  <main>
    <h1>Wandergruppe der Schule</h1>
    <p>Einmal im Monat gehen wir zusammen raus. Alle aus Klasse 5 bis 12 dürfen mit.</p>
    <p>Die nächsten Ziele stehen auf der Seite <a href="touren.html">Touren</a>.</p>
  </main>
</body>
</html>
`, 'touren.html': kopf('Unsere Touren') + `<body>
  <nav>
    <a href="index.html">Start</a>
    <a href="touren.html">Touren</a>
  </nav>
  <main>
    <h1>Unsere Touren</h1>
    <table>
      <tr><th>Monat</th><th>Ziel</th><th>Länge</th></tr>
      <tr><td>April</td><td>Rund um den Stausee</td><td>8 km</td></tr>
      <tr><td>Mai</td><td>Zur alten Mühle</td><td>12 km</td></tr>
      <tr><td>Juni</td><td>Auf den Aussichtsturm</td><td>10 km</td></tr>
    </table>
  </main>
</body>
</html>
`, 'style.css': `body {
  margin: 0;
  font-family: sans-serif;
  line-height: 1.5;
}

nav {
  background-color: #1f5c3a;
  padding: 14px 20px;
}

nav a {
  color: white;
  margin-right: 20px;
}

main {
  padding: 10px 20px;
}

table {
  border-collapse: collapse;
}

th, td {
  border: 1px solid #999;
  padding: 6px 14px;
  text-align: left;
}
` } },
  { titel: 'Kästen: Flexbox und kleine Bildschirme', dateien: {
    'index.html': kopf('Projekttage') + `<body>
  <h1>Projekttage</h1>
  <div class="karten">
    <section class="karte">
      <h2>Roboter</h2>
      <p>Baue einen Roboter, der einer Linie folgt.</p>
    </section>
    <section class="karte">
      <h2>Kochen</h2>
      <p>Drei Gänge aus dem Schulgarten.</p>
    </section>
    <section class="karte">
      <h2>Theater</h2>
      <p>Von der Idee zur Aufführung in drei Tagen.</p>
    </section>
  </div>
</body>
</html>
`, 'style.css': `* {
  box-sizing: border-box;
}

body {
  margin: 24px;
  font-family: sans-serif;
  background-color: #f3f0ff;
}

.karten {
  display: flex;
  gap: 16px;
}

.karte {
  flex: 1;
  padding: 16px;
  border-radius: 10px;
  background-color: white;
}

.karte h2 {
  margin-top: 0;
  color: rebeccapurple;
}

/* Auf schmalen Bildschirmen untereinander */
@media (max-width: 600px) {
  .karten {
    flex-direction: column;
  }
}
` } },
  { titel: 'JavaScript: Knopf und Zähler', dateien: {
    'index.html': kopf('Zähler') + `<body>
  <h1>Wie viele Liegestütze?</h1>
  <p id="stand">0</p>
  <button id="plus">Noch einer</button>
  <button id="null">Von vorn</button>
  <script src="script.js"></script>
</body>
</html>
`, 'style.css': `body {
  font-family: sans-serif;
  text-align: center;
}

#stand {
  font-size: 90px;
  margin: 10px;
}

button {
  font-size: 20px;
  padding: 10px 20px;
}

.geschafft {
  color: green;
}
`, 'script.js': `let anzahl = 0;
const stand = document.querySelector("#stand");

function zeige() {
  stand.textContent = anzahl;
  stand.classList.toggle("geschafft", anzahl >= 10);
}

document.querySelector("#plus").addEventListener("click", function () {
  anzahl = anzahl + 1;
  zeige();
  console.log("Stand:", anzahl);
});

document.querySelector("#null").addEventListener("click", function () {
  anzahl = 0;
  zeige();
});
` } },
  { titel: 'Formular: Eingaben prüfen', dateien: {
    'index.html': kopf('Anmeldung') + `<body>
  <h1>Anmeldung zum Turnier</h1>
  <form id="anmeldung">
    <label>Name <input name="name" required></label>
    <label>Klasse <input name="klasse" type="number" min="5" max="12" required></label>
    <label>Sportart
      <select name="sport">
        <option>Volleyball</option>
        <option>Tischtennis</option>
      </select>
    </label>
    <button>Anmelden</button>
  </form>
  <p id="meldung"></p>
  <script src="script.js"></script>
</body>
</html>
`, 'style.css': `body {
  max-width: 420px;
  margin: 24px auto;
  padding: 0 16px;
  font-family: sans-serif;
}

label {
  display: block;
  margin-bottom: 14px;
}

input, select {
  display: block;
  box-sizing: border-box;
  width: 100%;
  padding: 8px;
  font-size: 16px;
}

button {
  padding: 10px 18px;
  font-size: 16px;
}

.fehler {
  color: firebrick;
}
`, 'script.js': `const formular = document.querySelector("#anmeldung");
const meldung = document.querySelector("#meldung");

formular.addEventListener("submit", function (ereignis) {
  ereignis.preventDefault();
  const daten = new FormData(formular);
  const klasse = Number(daten.get("klasse"));

  if (klasse < 7) {
    meldung.textContent = "Das Turnier ist ab Klasse 7.";
    meldung.className = "fehler";
  } else {
    meldung.textContent = daten.get("name") + " ist dabei: " + daten.get("sport");
    meldung.className = "";
  }
});
` } },
];
