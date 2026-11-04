<!DOCTYPE html>
<html lang="eu">
  <head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Instalazio scripten sortzailea</title>

    <link href="https://fonts.googleapis.com/css?family=Raleway&display=swap" rel="stylesheet">
    <link href="https://fonts.googleapis.com/css?family=Roboto&display=swap" rel="stylesheet">
    <link href="https://fonts.googleapis.com/css?family=Roboto+Slab&display=swap" rel="stylesheet">
    <link href="https://fonts.googleapis.com/css?family=Roboto+Condensed&display=swap" rel="stylesheet">
    <link href="https://fonts.googleapis.com/css?family=Cutiva+Mono&display=swap" rel="stylesheet">
    <link href="/main.css?v=20261028" rel="stylesheet">

    <style>

      .wizard-intro {
        margin-bottom: 32px;
        color: #888;
        font-size: 0.95em;
      }

      nav {
        margin-bottom: 28px;
      }

      nav a {
        margin-right: 15px;
        font-weight: bold;
      }

      /* Fields */
      .field {
        margin-bottom: 18px;
      }

      .field:last-child {
        margin-bottom: 0;
      }

      .field label {
        display: block;
        margin-bottom: 6px;
        font-weight: 600;
        font-size: 0.95em;
      }

      .field input[type="text"],
      .field input[type="email"],
      .field input[type="url"],
      .field textarea {
        width: 100%;
        padding: 9px 12px;
        border-radius: 5px;
        font-size: 0.95em;
        font-family: inherit;
        background: rgba(255,255,255,0.07);
        border: 1px solid rgba(255,255,255,0.2);
        color: inherit;
      }

      .field textarea {
        resize: vertical;
        font-family: monospace;
        font-size: 0.85em;
        min-height: 120px;
      }

      .field input[type="text"]:focus,
      .field input[type="email"]:focus,
      .field input[type="url"]:focus,
      .field textarea:focus {
        outline: none;
        border-color: rgba(255,255,255,0.5);
      }

      /* Radio groups */
      .radio-group {
        display: flex;
        gap: 12px;
        flex-wrap: wrap;
      }

      .radio-option {
        display: flex;
        align-items: center;
        gap: 7px;
        cursor: pointer;
        padding: 8px 16px;
        border-radius: 6px;
        border: 1px solid rgba(255,255,255,0.2);
        transition: background 0.15s, border-color 0.15s;
        font-size: 0.95em;
        user-select: none;
      }

      .radio-option:hover {
        background: rgba(255,255,255,0.08);
      }

      .radio-option input[type="radio"] {
        accent-color: currentColor;
      }

      /* Checkbox fields */
      .checkbox-label {
        display: flex;
        align-items: center;
        gap: 8px;
        cursor: pointer;
        font-weight: 600;
        font-size: 0.95em;
        margin-bottom: 10px;
        user-select: none;
      }

      .checkbox-label input[type="checkbox"] {
        width: 17px;
        height: 17px;
        accent-color: currentColor;
        cursor: pointer;
      }

      .checkbox-store {
        display: flex;
        gap: 12px;
        flex-wrap: wrap;
      }

      .store-option {
        display: flex;
        align-items: center;
        gap: 7px;
        cursor: pointer;
        padding: 8px 16px;
        border-radius: 6px;
        border: 1px solid rgba(255,255,255,0.2);
        transition: background 0.15s, border-color 0.15s;
        font-size: 0.95em;
        user-select: none;
      }

      .store-option:hover {
        background: rgba(255,255,255,0.08);
      }

      .store-option input[type="checkbox"] {
        accent-color: currentColor;
      }

      /* Conditional blocks */
      .conditional {
        display: none;
      }

      .conditional.visible {
        display: block;
      }

      /* ASCII textarea area */
      .ascii-block {
        display: none;
        margin-top: 10px;
      }

      .ascii-block.visible {
        display: block;
      }

      /* Language list */
      .hizkuntzak-block-inner {
        background: rgba(255,255,255,0.04);
        border: 1px solid rgba(255,255,255,0.12);
        border-radius: 7px;
        padding: 14px 16px;
        margin-bottom: 18px;
      }

      .hizkuntzak-block-inner > label {
        display: block;
        font-weight: 600;
        font-size: 0.95em;
        margin-bottom: 10px;
      }

      .hizkuntza-row {
        display: flex;
        gap: 8px;
        align-items: center;
        margin-bottom: 8px;
      }

      .hizkuntza-row input[type="text"] {
        padding: 7px 10px;
        border-radius: 5px;
        font-size: 0.9em;
        font-family: inherit;
        background: rgba(255,255,255,0.07);
        border: 1px solid rgba(255,255,255,0.2);
        color: inherit;
      }

      .hizkuntza-row input[type="text"]:focus {
        outline: none;
        border-color: rgba(255,255,255,0.5);
      }

      .hizkuntza-row .kod-input {
        width: 72px;
        flex: 0 0 72px;
      }

      .hizkuntza-row .izen-input {
        flex: 1;
      }

      .btn-kendu {
        flex: 0 0 auto;
        background: rgba(255,80,80,0.12);
        border: 1px solid rgba(255,80,80,0.25);
        color: inherit;
        padding: 6px 11px;
        border-radius: 5px;
        cursor: pointer;
        font-size: 0.85em;
        opacity: 0.85;
        transition: background 0.15s;
      }

      .btn-kendu:hover:not(:disabled) {
        background: rgba(255,80,80,0.25);
        opacity: 1;
      }

      .btn-kendu:disabled {
        opacity: 0.3;
        cursor: not-allowed;
      }

      .btn-gehitu {
        margin-top: 4px;
        background: rgba(255,255,255,0.07);
        border: 1px solid rgba(255,255,255,0.18);
        color: inherit;
        padding: 7px 14px;
        border-radius: 5px;
        cursor: pointer;
        font-size: 0.85em;
        transition: background 0.15s;
      }

      .btn-gehitu:hover {
        background: rgba(255,255,255,0.13);
      }

      /* URL entry list */
      .url-entry {
        margin-bottom: 10px;
        padding: 10px 12px;
        border: 1px solid rgba(255,255,255,0.1);
        border-radius: 6px;
        font-size: 1rem;
      }

      .url-entry-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        margin-bottom: 6px;
      }

      .url-entry-title {
        font-size: 0.85em;
        font-weight: 600;
        opacity: 0.75;
      }

      .url-entry-main {
        display: flex;
        align-items: center;
        gap: 6px;
        margin-bottom: 6px;
      }

      .url-entry-main:last-child {
        margin-bottom: 0;
      }

      .url-entry-main input[type="text"],
      .url-entry-main input[type="url"] {
        flex: 1;
        padding: 9px 12px;
        border-radius: 5px;
        font-size: 0.95em;
        font-family: inherit;
        background: rgba(255,255,255,0.07);
        border: 1px solid rgba(255,255,255,0.2);
        color: inherit;
        width: 100%;
      }

      .url-entry-main input[type="text"]:focus,
      .url-entry-main input[type="url"]:focus {
        outline: none;
        border-color: rgba(255,255,255,0.5);
      }

      .url-lang-label {
        color: rgba(255,255,255,0.6);
        font-size: 0.85em;
        flex: 0 0 110px;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .url-prefix,
      .url-suffix {
        color: rgba(255,255,255,0.45);
        font-family: monospace;
        font-size: 0.85em;
        white-space: nowrap;
        flex: 0 0 auto;
      }

      .url-entry-previews {
        margin-top: 4px;
        padding-left: 4px;
      }

      .url-preview-line {
        display: block;
        font-family: monospace;
        font-size: 0.82em;
        color: rgba(255,255,255,0.38);
        line-height: 1.6;
        white-space: pre;
      }

      /* Submit area */
      .submit-area {
        margin-top: 36px;
        text-align: center;
      }

      .btn-sortu {
        box-shadow: 1px 1px 9px #599;
        background-color: #133;
        text-transform: uppercase;
        color: #599;
        padding: 0.5em 1em;
        font-family: "Roboto Condensed", sans-serif;
        font-weight: bold;
        font-size: 1.2rem;
        margin: 1em 0.5em 1em 0;
        margin-right: 0.5em;
        margin-left: 0px;
        display: inline-block;
        text-decoration: none;
        border: none;
        border-radius: 4em;
        line-height: 1em;
      }

      .btn-sortu:hover {
        box-shadow: 2px 2px 4px #133, -10px 14px 16px rgba(25, 100, 170, .7), 16px -15px 20px rgba(5, 120, 155, .4), -28px -4px 14px rgba(155, 100, 0, .5);
        background-color: #ddd;
        color: #133;
      }
    </style>
  </head>
  <body>

    <div id="container">

      <form id="wizard-form" onsubmit="return false;">

        <div class="card">

        <h3>Instalazio scripten sortzailea</h3>

        <p class="wizard-intro">Erantzun galdera hauei, eta <span id="sistema-izena">GNU/Linux + Steam Deck</span> sistemetan erabiltzeko instalazio scripta sortuko da automatikoki.</p>

        <!-- SECTION 0: Sistema eragilea -->

          <h4>Sistema eragilea</h4>

          <div class="field">
            <label>Zer sistematarako sortu nahi duzu instalatzailea?</label>
            <div class="radio-group">
              <label class="radio-option">
                <input type="radio" name="sistema" value="linux" required checked>
                GNU/Linux + Steam Deck
              </label>
              <label class="radio-option">
                <input type="radio" name="sistema" value="windows">
                Windows
              </label>
            </div>
          </div>

        <!-- SECTION 1: Oinarrizko datuak -->

          <h4>Oinarrizko datuak</h4>

          <!-- Jokoaren izena -->
          <div class="field">
            <label for="joko-izena">Jokoaren izena</label>
            <input type="text" id="joko-izena" name="joko_izena" placeholder="adb. Nire Jokoa">
          </div>

          <!-- Motorra -->
          <div class="field">
            <label>Zer motor erabilita garatu dute jokoa?</label>
            <div class="radio-group">
              <label class="radio-option">
                <input type="radio" name="motor" value="unity" required checked>
                Unity
              </label>
              <label class="radio-option">
                <input type="radio" name="motor" value="beste">
                Beste bat
              </label>
            </div>
          </div>

          <!-- Itzultzailea -->
          <div class="field">
            <label for="itzultzailea">Itzulpenaren egilea</label>
            <input type="text" id="itzultzailea" name="itzultzailea">
          </div>

          <!-- Emaila -->
          <div class="field">
            <label for="emaila">Harremanetarako email helbidea</label>
            <input type="email" id="emaila" name="emaila" placeholder="adb. kontaktua@adibidea.eus">
          </div>

        <!-- SECTION 2: Dendak -->
          <h4>Dendak</h4>

          <!-- Dendak -->
          <div class="field">
            <label>Kontuan hartu beharreko dendak</label>
            <div class="checkbox-store">
              <label class="store-option">
                <input type="checkbox" name="denda_steam" id="denda-steam" value="1">
                Steam
              </label>
              <label class="store-option">
                <input type="checkbox" name="denda_gog" id="denda-gog" value="1">
                GOG
              </label>
            </div>
          </div>

          <!-- Steam karpeta (conditional) -->
          <div class="conditional" id="steam-karpeta-block">
            <div class="field">
              <label for="steam-karpeta">Steameko karpetaren izena</label>
              <input type="text" id="steam-karpeta" name="steam_karpeta" placeholder="adb. NireJokoa">
            </div>
          </div>

          <!-- GOG karpeta (conditional) -->
          <div class="conditional" id="gog-karpeta-block">
            <div class="field">
              <label for="gog-karpeta">GOGeko karpetaren izena</label>
              <input type="text" id="gog-karpeta" name="gog_karpeta" placeholder="adb. NireJokoa">
            </div>
          </div>

          <!-- Azpikarpeta -->
          <div class="conditional" id="azpikarpeta-block">
            <div class="field">
              <label for="subdir-input">Jokoko datuen azpikarpeta</label>
              <input type="text" id="subdir-input" name="subdir" placeholder="adb. NireJokoa_Data">
            </div>
          </div>

        <!-- SECTION 3: Itzulpena -->
          <h4>Itzulpena</h4>

          <!-- Hizkuntza gainidatzi -->
          <div class="field">
            <label>Zer hizkuntza gainidatzi nahi den galdetu?</label>
            <div class="radio-group">
              <label class="radio-option">
                <input type="radio" name="hizkuntza_galdetu" value="bai" required>
                Bai
              </label>
              <label class="radio-option">
                <input type="radio" name="hizkuntza_galdetu" value="ez" checked>
                Ez
              </label>
            </div>
          </div>

          <!-- Hizkuntzen zerrenda -->
          <div class="conditional" id="hizkuntzak-block">
            <div class="hizkuntzak-block-inner">
              <label>Hizkuntzak</label>
              <div id="hizkuntzak-zerrenda"></div>
              <button type="button" id="hizkuntza-gehitu-btn" class="btn-gehitu">+ Gehitu hizkuntza</button>
            </div>
          </div>

          <!-- Beste bat -->
          <div class="conditional field" id="beste-itzulpen-block">
            <label>Itzulpenaren ZIP fitxategia</label>
            <div id="l10n-url-zerrenda"></div>
          </div>

          <!-- Unity EMIP -->
          <div class="conditional field" id="emip-block">
            <label>EMIP fitxategiak</label>
            <div id="emip-url-zerrenda"></div>
            <button type="button" id="emip-url-gehitu-btn" class="btn-gehitu">+ Gehitu fitxategia</button>
          </div>

          <!-- data.unity3d -->
          <div class="conditional field" id="unity3d-block">
              <label>Baliabideak data.unity3d fitxategi batean daude?</label>
              <div class="radio-group">
                <label class="radio-option">
                  <input type="radio" name="unity3d" value="bai">
                  Bai
                </label>
                <label class="radio-option">
                  <input type="radio" name="unity3d" value="ez" checked>
                  Ez
                </label>
              </div>
            </div>

            <!-- data.unity3d konprimatuta -->
            <div class="conditional field" id="unity3d-konprimatu-block">
                <label>Baliabideen data.unity3d fitxategia konprimatuta dago?</label>
                <div class="radio-group">
                  <label class="radio-option">
                    <input type="radio" name="unity3d_konprimatu" value="bai">
                    Bai
                  </label>
                  <label class="radio-option">
                    <input type="radio" name="unity3d_konprimatu" value="ez" checked>
                    Ez
                  </label>
                </div>
          </div>


        <!-- SECTION 4: ASCII artea -->
          <h4>ASCII artea</h4>

          <!-- Hasierako ASCII artea -->
          <div class="field">
            <label class="checkbox-label">
              <input type="checkbox" id="ascii-hasiera-check" name="ascii_hasiera_aktibo" value="1">
              Hasierako ASCII artea
            </label>
            <div class="ascii-block" id="ascii-hasiera-block">
              <textarea name="ascii_hasiera" placeholder="Idatzi ASCII artea hemen..."></textarea>
            </div>
          </div>

          <!-- Amaierako ASCII artea -->
          <div class="field">
            <label class="checkbox-label">
              <input type="checkbox" id="ascii-amaiera-check" name="ascii_amaiera_aktibo" value="1">
              Amaierako ASCII artea
            </label>
            <div class="ascii-block" id="ascii-amaiera-block">
              <textarea name="ascii_amaiera" placeholder="Idatzi ASCII artea hemen..."></textarea>
            </div>
          </div>

        <!-- Submit -->
        <div class="submit-area">
          <button type="submit" class="button btn-sortu">Sortu instalatzailea</button>
        </div>

      </form>

    </div>

    <script>
    (function () {
      var form = document.getElementById('wizard-form');

      // ── Helpers ──────────────────────────────────────────────────────────

      function show(id) { document.getElementById(id).classList.add('visible'); }
      function hide(id) { document.getElementById(id).classList.remove('visible'); }
      function radioVal(name) {
        var el = form.querySelector('input[name="' + name + '"]:checked');
        return el ? el.value : null;
      }
      function getVal(id) {
        var el = document.getElementById(id);
        return el ? el.value : '';
      }
      function bashQuote(val) {
        return '"' + val.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\$/g, '\\$').replace(/`/g, '\\`') + '"';
      }
      // set "izena=balioa" (komatxoak kendu, % bikoiztu)
      function batSet(name, val) {
        return 'set "' + name + '=' + val.replace(/"/g, '').replace(/%/g, '%%') + '"';
      }
      // echo( testua — komatxoetatik kanpoko karaktere bereziei ihes egin
      function batEcho(text) {
        var out = '', inQuote = false;
        for (var i = 0; i < text.length; i++) {
          var c = text[i];
          if (c === '"') inQuote = !inQuote;
          if (c === '%') out += '%%';
          else if (!inQuote && '^&|<>'.indexOf(c) !== -1) out += '^' + c;
          else out += c;
        }
        return 'echo(' + out;
      }
      function sanitizeGameName(name) {
        return name.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
          .replace(/ß/g, 'ss').replace(/ø/g, 'o').replace(/æ/g, 'ae').replace(/œ/g, 'oe')
          .toLowerCase()
          .replace(/[^a-z0-9 ]/g, '')
          .trim()
          .replace(/\s+/g, '-');
      }

      // ── Language list ────────────────────────────────────────────────────

      var hizkuntzak = [
        { kodea: 'es', label: 'Gaztelania' },
        { kodea: 'fr', label: 'Frantsesa' }
      ];

      function renderHizkuntzak() {
        var zerrenda = document.getElementById('hizkuntzak-zerrenda');
        zerrenda.innerHTML = '';
        hizkuntzak.forEach(function (h, i) {
          var row = document.createElement('div');
          row.className = 'hizkuntza-row';

          var kodInput = document.createElement('input');
          kodInput.type = 'text';
          kodInput.className = 'kod-input';
          kodInput.placeholder = 'kodea';
          kodInput.value = h.kodea;
          kodInput.addEventListener('input', (function (idx) {
            return function () {
              hizkuntzak[idx].kodea = this.value;
              renderAllUrlEntries();
            };
          })(i));

          var izenInput = document.createElement('input');
          izenInput.type = 'text';
          izenInput.className = 'izen-input';
          izenInput.placeholder = 'izena';
          izenInput.value = h.label;
          izenInput.addEventListener('input', (function (idx) {
            return function () {
              hizkuntzak[idx].label = this.value;
              renderAllUrlEntries();
            };
          })(i));

          var kenduBtn = document.createElement('button');
          kenduBtn.type = 'button';
          kenduBtn.className = 'btn-kendu';
          kenduBtn.textContent = '✕';
          kenduBtn.disabled = hizkuntzak.length <= 2;
          kenduBtn.addEventListener('click', (function (idx) {
            return function () {
              if (hizkuntzak.length > 2) {
                hizkuntzak.splice(idx, 1);
                renderHizkuntzak();
                renderAllUrlEntries();
              }
            };
          })(i));

          row.appendChild(kodInput);
          row.appendChild(izenInput);
          row.appendChild(kenduBtn);
          zerrenda.appendChild(row);
        });
      }

      document.getElementById('hizkuntza-gehitu-btn').addEventListener('click', function () {
        hizkuntzak.push({ kodea: '', label: '' });
        renderHizkuntzak();
        renderAllUrlEntries();
      });

      // ── URL entry lists ──────────────────────────────────────────────────

      var emipRows = [{ single: '', byLang: {} }];
      var l10nRows = [{ single: '', byLang: {} }];

      function renderAllUrlEntries() {
        renderFileRows('emip-url-zerrenda', emipRows, 'emip_url', 'EMIP fitxategia', true);
        renderFileRows('l10n-url-zerrenda', l10nRows, 'l10n_url', 'l10n fitxategia', false);
      }

      // ── File rows: full URL per file, per language ──────────────────────

      function renderFileRows(containerId, rowsArr, nameBase, titleLabel, allowMultiple) {
        var container = document.getElementById(containerId);
        if (!container) return;
        var multiLang = radioVal('hizkuntza_galdetu') === 'bai';

        container.innerHTML = '';
        rowsArr.forEach(function (row, i) {
          var entry = document.createElement('div');
          entry.className = 'url-entry';

          if (allowMultiple) {
            var header = document.createElement('div');
            header.className = 'url-entry-header';

            var title = document.createElement('span');
            title.className = 'url-entry-title';
            title.textContent = titleLabel + ' #' + (i + 1);
            header.appendChild(title);

            var kenduBtn = document.createElement('button');
            kenduBtn.type = 'button';
            kenduBtn.className = 'btn-kendu';
            kenduBtn.textContent = '✕';
            kenduBtn.disabled = rowsArr.length <= 1;
            kenduBtn.addEventListener('click', (function (idx) {
              return function () {
                if (rowsArr.length > 1) {
                  rowsArr.splice(idx, 1);
                  renderFileRows(containerId, rowsArr, nameBase, titleLabel, allowMultiple);
                }
              };
            })(i));
            header.appendChild(kenduBtn);

            entry.appendChild(header);
          }

          if (multiLang) {
            hizkuntzak.forEach(function (h, hi) {
              var line = document.createElement('div');
              line.className = 'url-entry-main';

              var label = document.createElement('span');
              label.className = 'url-lang-label';
              label.textContent = (h.label || h.kodea || '?') + ':';
              line.appendChild(label);

              var inp = document.createElement('input');
              inp.type = 'url';
              inp.name = nameBase + '_' + i + '_' + hi;
              inp.placeholder = 'https://...';
              inp.value = row.byLang[hi] || '';
              inp.addEventListener('input', (function (r, idx) {
                return function () { r.byLang[idx] = this.value; };
              })(row, hi));
              line.appendChild(inp);

              entry.appendChild(line);
            });
          } else {
            var line = document.createElement('div');
            line.className = 'url-entry-main';

            var inp = document.createElement('input');
            inp.type = 'url';
            inp.name = nameBase + '_' + i;
            inp.placeholder = 'https://...';
            inp.value = row.single || '';
            inp.addEventListener('input', (function (r) {
              return function () { r.single = this.value; };
            })(row));
            line.appendChild(inp);

            entry.appendChild(line);
          }

          container.appendChild(entry);
        });
      }

      document.getElementById('emip-url-gehitu-btn').addEventListener('click', function () {
        emipRows.push({ single: '', byLang: {} });
        renderFileRows('emip-url-zerrenda', emipRows, 'emip_url', 'EMIP fitxategia', true);
      });

      // ── hizkuntza_galdetu ────────────────────────────────────────────────

      form.querySelectorAll('input[name="hizkuntza_galdetu"]').forEach(function (el) {
        el.addEventListener('change', updateHizkuntzaGaldetu);
      });

      function updateHizkuntzaGaldetu() {
        if (radioVal('hizkuntza_galdetu') === 'bai') {
          show('hizkuntzak-block');
          renderHizkuntzak();
        } else {
          hide('hizkuntzak-block');
        }
        renderAllUrlEntries();
      }

      // ── Dendak ──────────────────────────────────────────────────────────

      document.getElementById('denda-steam').addEventListener('change', updateDendak);
      document.getElementById('denda-gog').addEventListener('change', updateDendak);
      function updateDendak() {
        document.getElementById('denda-steam').checked ? show('steam-karpeta-block') : hide('steam-karpeta-block');
        document.getElementById('denda-gog').checked ? show('gog-karpeta-block') : hide('gog-karpeta-block');
        document.getElementById('denda-steam').checked || document.getElementById('denda-gog').checked ? show('azpikarpeta-block') : hide('azpikarpeta-block');
      }

      // ── Motor ────────────────────────────────────────────────────────────

      form.querySelectorAll('input[name="motor"]').forEach(function (el) {
        el.addEventListener('change', updateMotor);
      });
      function updateMotor() {
        var val = radioVal('motor');
        if (val === 'unity') {
          hide('beste-itzulpen-block');
          show('unity3d-block');
          show('emip-block');
        } else if (val === 'beste') {
          show('beste-itzulpen-block');
          hide('unity3d-block');
          hide('unity3d-konprimatu-block');
          hide('emip-block');
        } else {
          hide('beste-itzulpen-block');
          hide('unity3d-block');
          hide('unity3d-konprimatu-block');
          hide('emip-block');
        }
      }

      // ── unity3d → unity3d konprimatu ─────────────────────────────────────

      form.querySelectorAll('input[name="unity3d"]').forEach(function (el) {
        el.addEventListener('change', updateUnity3d);
      });
      function updateUnity3d() {
        radioVal('unity3d') === 'bai' ? show('unity3d-konprimatu-block') : hide('unity3d-konprimatu-block');
      }

      // ── ASCII art checkboxes ─────────────────────────────────────────────

      document.getElementById('ascii-hasiera-check').addEventListener('change', updateAscii);
      document.getElementById('ascii-amaiera-check').addEventListener('change', updateAscii);
      function updateAscii() {
        document.getElementById('ascii-hasiera-check').checked ? show('ascii-hasiera-block') : hide('ascii-hasiera-block');
        document.getElementById('ascii-amaiera-check').checked ? show('ascii-amaiera-block') : hide('ascii-amaiera-block');
      }

      // ── Sistema eragilea ─────────────────────────────────────────────────

      form.querySelectorAll('input[name="sistema"]').forEach(function (el) {
        el.addEventListener('change', updateSistema);
      });
      function updateSistema() {
        document.getElementById('sistema-izena').textContent =
          radioVal('sistema') === 'windows' ? 'Windows' : 'GNU/Linux + Steam Deck';
      }

      // ── Initial render ───────────────────────────────────────────────────

      // Aplikatu HTMLko lehenetsitako balioak (checked) blokeetan
      updateSistema();
      updateDendak();
      updateUnity3d();
      updateMotor(); // updateUnity3d() ondoren: Unity ez bada konprimatu-blokea ezkutatzen du
      updateAscii();
      updateHizkuntzaGaldetu(); // renderAllUrlEntries() ere deitzen du

      // ── Script sortzailea ────────────────────────────────────────────────

      function generateScript() {
        var lines = [];
        var steamChecked = document.getElementById('denda-steam').checked;
        var isUnity = radioVal('motor') === 'unity';
        var isBeste = radioVal('motor') === 'beste';
        var hizkuntzaGaldetu = radioVal('hizkuntza_galdetu') === 'bai';

        lines.push('#!/usr/bin/env bash');
        lines.push('');

        lines.push('gamename=' + bashQuote(getVal('joko-izena')));
        lines.push('author=' + bashQuote(getVal('itzultzailea')));
        lines.push('email=' + bashQuote(getVal('emaila')));
        lines.push('');

        if (steamChecked) {
          lines.push('steamfolder=' + bashQuote(getVal('steam-karpeta')));
        }
        if (document.getElementById('denda-gog').checked) {
          lines.push('gogfolder=' + bashQuote(getVal('gog-karpeta')));
        }
        lines.push('subdir=' + bashQuote(getVal('subdir-input')));
        lines.push('');

        if (isUnity) {
          lines.push('itzultool_version=0.4');
          lines.push('itzultool_filename=itzultool-"$itzultool_version"-linux-x64');
        }

        lines.push('tempfolder=' + sanitizeGameName(getVal('joko-izena')) + '-eu-instalazioa');
        lines.push('');

        if (isUnity) {
          lines.push(generateFileVars('emip_file', filledRows(emipRows), true));
          lines.push('');
        } else if (isBeste) {
          lines.push(generateFileVars('l10n_file', l10nRows.slice(0, 1), false));
          lines.push('');
        }

        var asciiHasiera = (form.querySelector('[name="ascii_hasiera"]') || {}).value || '';
        var asciiAmaiera = (form.querySelector('[name="ascii_amaiera"]') || {}).value || '';

        lines.push("ascii=$(cat <<'END'");
        lines.push(asciiHasiera);
        lines.push('END');
        lines.push(')');
        lines.push('');
        lines.push("endascii=$(cat <<'END'");
        lines.push(asciiAmaiera);
        lines.push('END');
        lines.push(')');

        // ── FUNTZIOAK ──────────────────────────────────────────────────────
        lines.push('');
        lines.push('# FUNTZIOAK');
        lines.push('');

        if (hizkuntzaGaldetu) {
          lines.push(generateChooseLangFunction());
          lines.push('');
        }
        if (steamChecked) {
          lines.push(generateGetSteamPathFunction());
          lines.push('');
        }
        lines.push(generateSetPathManuallyFunction());
        lines.push('');
        lines.push(generateGetGamePathFunction(steamChecked));
        lines.push('');
        lines.push(generateCreateTempFolderFunction());
        lines.push('');
        lines.push(generateHandleErrorFunction());
        if (isUnity) {
          lines.push('');
          lines.push(generateDownloadItzultoolFunction());
          lines.push('');
          lines.push(generateDownloadEmipFunction());
          lines.push('');
          lines.push(generateApplyEmipFunction());
        } else if (isBeste) {
          lines.push('');
          lines.push(generateDownloadL10nFunction());
          lines.push('');
          lines.push(generateApplyL10nFunction());
        }
        lines.push('');
        lines.push(generateFinalMessageFunction());

        // ── EXEKUZIOA ──────────────────────────────────────────────────────
        lines.push('');
        lines.push('# EXEKUZIOA');
        lines.push('');
        lines.push('echo ""');
        lines.push('echo "$ascii"');
        lines.push('echo ""');
        lines.push('echo "Itzultzailea: $author"');
        lines.push('echo ""');
        lines.push('echo "$gamename euskaraz - Instalatzen..."');
        lines.push('');
        lines.push('ok=1');

        if (hizkuntzaGaldetu) {
          lines.push('');
          lines.push('choose_overridden_lang "${1:-}"');
        }
        lines.push('');
        lines.push('get_game_path "${2:-}"');
        lines.push('');
        lines.push('create_temp_folder');
        if (isUnity) {
          lines.push('');
          lines.push('download_itzultool');
          lines.push('');
          lines.push('download_emip');
          lines.push('');
          lines.push('apply_emip');
        } else if (isBeste) {
          lines.push('');
          lines.push('download_l10n');
          lines.push('');
          lines.push('apply_l10n');
        }
        lines.push('');
        lines.push('final_message');
        lines.push('');
        lines.push('exit 0');

        return lines.join('\n');
      }

      function generateChooseLangFunction() {
        var n = hizkuntzak.length;
        var rangeStr = n === 2 ? '1 (' + hizkuntzak[0].label + ') edo 2 (' + hizkuntzak[1].label + ')' : '1-' + n;

        var ifCond = hizkuntzak.map(function (h) {
          return '"$1" == "' + h.kodea + '"';
        }).join(' || ');

        var promptLines = ['Zein hizkuntza gainidatzi nahi duzu?'];
        hizkuntzak.forEach(function (h, i) {
          promptLines.push('            ' + (i + 1) + ': ' + h.label);
        });
        promptLines.push('            (idatzi ' + rangeStr + ' eta sakatu SARTU tekla)');
        promptLines.push('            ');

        var caseLines = [];
        hizkuntzak.forEach(function (h, i) {
          caseLines.push('                ' + (i + 1) + " ) locale='" + h.kodea + "'; break;;");
        });

        return [
          'choose_overridden_lang() {',
          '    if [[ ' + ifCond + ' ]]; then',
          '        locale="$1"',
          '    else',
          '        while true; do',
          '            read -p "' + promptLines.join('\n') + '" esfr',
          '            case $esfr in',
        ].concat(caseLines).concat([
          '                * ) echo "',
          '                OKERREKO AUKERA. Idatzi ' + rangeStr + ' eta sakatu SARTU tekla.',
          '                ";;',
          '            esac',
          '        done',
          '    fi',
          '}',
        ]).join('\n');
      }

      function generateGetSteamPathFunction() {
        return [
          'get_steam_path() {',
          '    echo "STEAM dendako jokoaren instalazioa bilatzen..."',
          '    steamconfigpath=~/.steam/steam/config/libraryfolders.vdf',
          '    if [[ ! -f "$steamconfigpath" ]]; then',
          '        steamconfigpath=~/.var/app/com.valvesoftware.Steam/.local/share/Steam/config/libraryfolders.vdf',
          '        if [[ ! -f "$steamconfigpath" ]]; then',
          '            steamconfigpath=""',
          '            echo "EZIN IZAN DA STEAM-EKO KONFIGURAZIO FITXATEGIA AURKITU."',
          '        fi',
          '    fi',
          '',
          '    if [[ ! -z "$steamconfigpath" ]]; then',
          '        while read -r line; do',
          '            if [[ $line == \\"path\\"* ]]; then',
          "                base=$(echo $line | cut -d '\"' -f 4)",
          '                optpath="$base"/steamapps/common/$steamfolder',
          '                if [[ -d "$optpath" ]]; then',
          '                    paths+=("$optpath")',
          '                    #echo "Konfigurazioan $optpath aurkitu da..."',
          '                fi',
          '            fi',
          '        done < "$steamconfigpath"',
          '',
          '        if [[ ${#paths[@]} > 0 ]]; then',
          '            if [[ ${#paths[@]} == 1 ]]; then',
          '                path=${paths[0]}',
          '            else',
          '                # Galdetu erabiltzaileari',
          '                echo "Jokoarentzako karpeta posible bat baino gehiago aurkitu dira. Zein da jokoaren benetako karpeta?"',
          '                select selpath in "${paths[@]}"; do',
          '                    if [[ -z "$selpath" ]]; then',
          "                        printf 'Okerreko aukera.\\n' \"$selpath\" >&2",
          '                    else',
          '                        path="$selpath"',
          '                        break',
          '                    fi',
          '                done',
          '            fi',
          '        fi',
          '    fi',
          '}',
        ].join('\n');
      }

      function generateSetPathManuallyFunction() {
        return [
          'set_path_manually() {',
          '    read -p "Ez da jokoaren karpeta aurkitu. Idatzi eskuz non dagoen.',
          '    (adb. /home/erabiltzailea/.steam/steam/steamapps/common/$steamfolder)',
          '    Kokalekua: " path',
          '    while [[ ! -d "$path" ]]; do',
          '        read -p "Sartutako kokalekua ez da existitzen. Saiatu berriz.',
          '        (adb. /home/erabiltzailea/.steam/steam/steamapps/common/$steamfolder)',
          '        Kokalekua: " path',
          '    done',
          '}',
        ].join('\n');
      }

      function generateGetGamePathFunction(steamChecked) {
        var lines = [
          'get_game_path() {',
          '    path="$1"',
          '    paths=()',
          '',
          '    if [[ -z "$path" ]]; then',
        ];
        if (steamChecked) {
          lines.push('        get_steam_path');
          lines.push('        if [[ -z "$path" ]]; then');
          lines.push('            set_path_manually');
          lines.push('        fi');
        } else {
          lines.push('        set_path_manually');
        }
        lines.push('    fi');
        lines.push('');
        lines.push('    echo "Path: $path"');
        lines.push('    path="$path/$subdir"');
        lines.push('}');
        return lines.join('\n');
      }

      function generateCreateTempFolderFunction() {
        return [
          'create_temp_folder() {',
          '    mkdir $tempfolder',
          '    cd $tempfolder',
          '}',
        ].join('\n');
      }

      function generateHandleErrorFunction() {
        return [
          'handle_error() {',
          '    if [[ $ok == 0 ]]; then',
          '        echo "Huts egin du."',
          '        echo "Instalazioko fitxategiak ezabatzen..."',
          '        cd ..',
          '        rm -R $tempfolder/',
          '',
          '        # Errorea',
          '        echo ""',
          '        echo "✗ ✗ ✗ ✗ ✗ ✗ ✗ ✗ ✗ ✗ ✗ ✗ ✗ ✗ ✗ ✗ ✗ ✗ ✗ ✗ ✗ ✗ ✗ ✗ ✗ ✗ ✗ ✗"',
          '        echo "✗ ✗ ✗ ✗ ✗ ✗ ✗ ✗ ✗ ✗ ✗ ✗ ✗ ✗ ✗ ✗ ✗ ✗ ✗ ✗ ✗ ✗ ✗ ✗ ✗ ✗ ✗ ✗"',
          '        echo ""',
          '        echo "Arazoren bat gertatu da \'$gamename\' jokoaren euskaratzea instalatzean. Saiatu berriro edo idatzi $email helbidera lagun zaitzadan."',
          '',
          '        exit 1',
          '    fi',
          '}',
        ].join('\n');
      }

      function generateDownloadItzultoolFunction() {
        return [
          'download_itzultool() {',
          '    echo ""',
          '    echo "ItzulTool deskargatzen..."',
          '',
          '    # Deskargatu ItzulTool',
          '    wget https://github.com/ibaios/itzultool/releases/download/v"$itzultool_version"/"$itzultool_filename" || ok=0',
          '',
          '    handle_error',
          '',
          '    chmod +x ./"$itzultool_filename" || ok=0',
          '',
          '    handle_error',
          '',
          '    echo "Deskargatuta."',
          '}',
        ].join('\n');
      }

      function filledRows(rowsArr) {
        var multiLang = radioVal('hizkuntza_galdetu') === 'bai';
        return rowsArr.filter(function (row) {
          return multiLang
            ? hizkuntzak.some(function (h, hi) { return row.byLang[hi]; })
            : !!row.single;
        });
      }

      // emip_file_0_es="..." / emip_file_0="..." / l10n_file_es="..." / l10n_file="..."
      function generateFileVars(prefix, rows, numbered, isBat) {
        var multiLang = radioVal('hizkuntza_galdetu') === 'bai';
        var assign = isBat ? batSet : function (name, val) { return name + '=' + bashQuote(val); };
        var lines = [];
        if (numbered) {
          lines.push(isBat ? batSet('file_count', String(rows.length)) : 'file_count=' + rows.length);
        }
        rows.forEach(function (row, i) {
          var base = numbered ? prefix + '_' + i : prefix;
          if (multiLang) {
            hizkuntzak.forEach(function (h, hi) {
              lines.push(assign(base + '_' + h.kodea, row.byLang[hi] || ''));
            });
          } else {
            lines.push(assign(base, row.single || ''));
          }
        });
        return lines.join('\n');
      }

      function generateDownloadEmipFunction() {
        var multiLang = radioVal('hizkuntza_galdetu') === 'bai';
        var varName = multiLang ? 'emip_file_${i}_${locale}' : 'emip_file_${i}';
        return [
          'download_emip() {',
          '    echo ""',
          '    echo "EMIP itzulpen-fitxategiak deskargatzen..."',
          '',
          '    for (( i=0; i<file_count; i++ )); do',
          '        varname="' + varName + '"',
          '        wget "${!varname}" -O emip_"$i".emip || ok=0',
          '',
          '        handle_error',
          '    done',
          '',
          '    echo "Deskargatuta."',
          '}',
        ].join('\n');
      }

      function generateApplyEmipFunction() {
        return [
          'apply_emip() {',
          '    echo ""',
          '    echo "Itzulpena aplikatzen. Honek luze jo dezake..."',
          '',
          '    for (( i=0; i<file_count; i++ )); do',
          '        ./"$itzultool_filename" applyemip emip_"$i".emip "$path" || ok=0',
          '',
          '        handle_error',
          '    done',
          '}',
        ].join('\n');
      }

      function generateDownloadL10nFunction() {
        var multiLang = radioVal('hizkuntza_galdetu') === 'bai';
        var varName = multiLang ? 'l10n_file_${locale}' : 'l10n_file';
        return [
          'download_l10n() {',
          '    echo ""',
          '    echo "Itzulpen-fitxategia deskargatzen..."',
          '',
          '    varname="' + varName + '"',
          '    wget "${!varname}" -O l10n.zip || ok=0',
          '',
          '    handle_error',
          '',
          '    echo "Deskargatuta."',
          '}',
        ].join('\n');
      }

      function generateApplyL10nFunction() {
        return [
          'apply_l10n() {',
          '    echo ""',
          '    echo "Itzulpena deskonprimatzen..."',
          '',
          '    python3 -m zipfile -e l10n.zip "$path" || ok=0',
          '',
          '    handle_error',
          '}',
        ].join('\n');
      }

      function generateFinalMessageFunction() {
        return [
          'final_message() {',
          '    echo ""',
          '    echo "Instalazioko fitxategiak ezabatzen..."',
          '    cd ..',
          '    rm -R $tempfolder/',
          '    echo "Eginda."',
          '',
          '    echo ""',
          '    echo "$endascii"',
          '    echo ""',
          '    echo "✔  Instalazioa behar bezala burutu da."',
          "    echo \"   Orain, '$gamename' euskaraz izango duzu.\"",
          '}',
        ].join('\n');
      }

      // ── Windows (.bat) script sortzailea ─────────────────────────────────

      function generateBatScript() {
        var lines = [];
        var steamChecked = document.getElementById('denda-steam').checked;
        var gogChecked = document.getElementById('denda-gog').checked;
        var isUnity = radioVal('motor') === 'unity';
        var isBeste = radioVal('motor') === 'beste';
        var hizkuntzaGaldetu = radioVal('hizkuntza_galdetu') === 'bai';

        lines.push('@echo off');
        lines.push('chcp 65001 >nul');
        lines.push('setlocal EnableExtensions DisableDelayedExpansion');
        lines.push('');

        lines.push(batSet('gamename', getVal('joko-izena')));
        lines.push(batSet('author', getVal('itzultzailea')));
        lines.push(batSet('email', getVal('emaila')));
        lines.push('');

        if (steamChecked) {
          lines.push(batSet('steamfolder', getVal('steam-karpeta')));
        }
        if (gogChecked) {
          lines.push(batSet('gogfolder', getVal('gog-karpeta')));
        }
        lines.push(batSet('subdir', getVal('subdir-input')));
        lines.push('');

        if (isUnity) {
          lines.push('set "itzultool_version=0.4"');
          lines.push('set "itzultool_filename=itzultool-%itzultool_version%-win-x64.exe"');
        }

        lines.push('set "tempfolder=%TEMP%\\' + sanitizeGameName(getVal('joko-izena')) + '-eu-instalazioa"');
        lines.push('');

        if (isUnity) {
          lines.push(generateFileVars('emip_file', filledRows(emipRows), true, true));
          lines.push('');
        } else if (isBeste) {
          lines.push(generateFileVars('l10n_file', l10nRows.slice(0, 1), false, true));
          lines.push('');
        }

        // ── EXEKUZIOA ──────────────────────────────────────────────────────
        lines.push(':: EXEKUZIOA');
        lines.push('');
        lines.push('echo.');
        lines.push('call :print_ascii');
        lines.push('echo.');
        lines.push('setlocal EnableDelayedExpansion');
        lines.push('echo(Itzultzailea: !author!');
        lines.push('echo.');
        lines.push('echo(!gamename! euskaraz - Instalatzen...');
        lines.push('endlocal');

        if (hizkuntzaGaldetu) {
          lines.push('');
          lines.push('call :choose_overridden_lang "%~1"');
        }
        lines.push('');
        lines.push('call :get_game_path "%~2"');
        var steps = ['create_temp_folder'];
        if (isUnity) {
          steps = steps.concat(['download_itzultool', 'download_emip', 'apply_emip']);
        } else if (isBeste) {
          steps = steps.concat(['download_l10n', 'apply_l10n']);
        }
        steps.forEach(function (step) {
          lines.push('');
          lines.push('call :' + step);
          lines.push('if errorlevel 1 goto handle_error');
        });
        lines.push('');
        lines.push('call :final_message');
        lines.push('');
        lines.push('echo.');
        lines.push('echo Sakatu edozein tekla irteteko...');
        lines.push('pause >nul');
        lines.push('exit /b 0');

        // ── FUNTZIOAK ──────────────────────────────────────────────────────
        lines.push('');
        lines.push(':: FUNTZIOAK');
        lines.push('');

        var asciiHasiera = (form.querySelector('[name="ascii_hasiera"]') || {}).value || '';
        var asciiAmaiera = (form.querySelector('[name="ascii_amaiera"]') || {}).value || '';

        lines.push(generateBatAsciiFunction('print_ascii', asciiHasiera));
        lines.push('');
        lines.push(generateBatAsciiFunction('print_endascii', asciiAmaiera));
        lines.push('');
        if (hizkuntzaGaldetu) {
          lines.push(generateBatChooseLangFunction());
          lines.push('');
        }
        if (steamChecked) {
          lines.push(generateBatGetSteamPathFunction());
          lines.push('');
        }
        lines.push(generateBatSetPathManuallyFunction(steamChecked, gogChecked));
        lines.push('');
        lines.push(generateBatGetGamePathFunction(steamChecked));
        lines.push('');
        lines.push(generateBatCreateTempFolderFunction());
        lines.push('');
        lines.push(generateBatHandleErrorFunction());
        if (isUnity) {
          lines.push('');
          lines.push(generateBatDownloadItzultoolFunction());
          lines.push('');
          lines.push(generateBatDownloadEmipFunction());
          lines.push('');
          lines.push(generateBatApplyEmipFunction());
        } else if (isBeste) {
          lines.push('');
          lines.push(generateBatDownloadL10nFunction());
          lines.push('');
          lines.push(generateBatApplyL10nFunction());
        }
        lines.push('');
        lines.push(generateBatFinalMessageFunction());

        // .bat fitxategiek CRLF behar dute (bestela goto/call etiketek huts egin dezakete)
        return lines.join('\n').split('\n').join('\r\n') + '\r\n';
      }

      function generateBatAsciiFunction(label, text) {
        var lines = [':' + label];
        text.split(/\r?\n/).forEach(function (l) {
          lines.push(batEcho(l));
        });
        lines.push('exit /b 0');
        return lines.join('\n');
      }

      function generateBatChooseLangFunction() {
        var n = hizkuntzak.length;
        var rangeStr = n === 2 ? '1 (' + hizkuntzak[0].label + ') edo 2 (' + hizkuntzak[1].label + ')' : '1-' + n;

        var lines = [
          ':choose_overridden_lang',
          'set "locale="',
        ];
        hizkuntzak.forEach(function (h) {
          lines.push('if "%~1"=="' + h.kodea + '" set "locale=' + h.kodea + '"');
        });
        lines.push('if defined locale exit /b 0');
        lines.push('');
        lines.push(':choose_overridden_lang_loop');
        lines.push('echo Zein hizkuntza gainidatzi nahi duzu?');
        hizkuntzak.forEach(function (h, i) {
          lines.push(batEcho('    ' + (i + 1) + ': ' + h.label));
        });
        lines.push(batEcho('    (idatzi ' + rangeStr + ' eta sakatu SARTU tekla)'));
        lines.push('set "esfr="');
        lines.push('set /p "esfr="');
        hizkuntzak.forEach(function (h, i) {
          lines.push('if "%esfr%"=="' + (i + 1) + '" set "locale=' + h.kodea + '"');
        });
        lines.push('if defined locale exit /b 0');
        lines.push('echo.');
        lines.push(batEcho('OKERREKO AUKERA. Idatzi ' + rangeStr + ' eta sakatu SARTU tekla.'));
        lines.push('echo.');
        lines.push('goto choose_overridden_lang_loop');
        return lines.join('\n');
      }

      function generateBatGetSteamPathFunction() {
        return [
          ':get_steam_path',
          'echo STEAM dendako jokoaren instalazioa bilatzen...',
          'set "steampath="',
          'for /f "tokens=2,*" %%a in (\'reg query "HKCU\\Software\\Valve\\Steam" /v SteamPath 2^>nul\') do set "steampath=%%b"',
          'if not defined steampath set "steampath=%ProgramFiles(x86)%\\Steam"',
          'set "steampath=%steampath:/=\\%"',
          'set "steamconfigpath=%steampath%\\steamapps\\libraryfolders.vdf"',
          'if not exist "%steamconfigpath%" set "steamconfigpath=%steampath%\\config\\libraryfolders.vdf"',
          'if exist "%steamconfigpath%" goto get_steam_path_read',
          'echo EZIN IZAN DA STEAM-EKO KONFIGURAZIO FITXATEGIA AURKITU.',
          'exit /b 0',
          '',
          ':get_steam_path_read',
          'set "paths_count=0"',
          'for /f "usebackq tokens=1,*" %%a in ("%steamconfigpath%") do if /i "%%~a"=="path" call :add_steam_path "%%~b"',
          'if %paths_count%==0 exit /b 0',
          'if %paths_count%==1 set "gamepath=%path_1%"',
          'if %paths_count%==1 exit /b 0',
          '',
          ':: Galdetu erabiltzaileari',
          'echo Jokoarentzako karpeta posible bat baino gehiago aurkitu dira. Zein da jokoaren benetako karpeta?',
          'set "i=1"',
          ':get_steam_path_list',
          'setlocal EnableDelayedExpansion',
          'echo(%i%: !path_%i%!',
          'endlocal',
          'set /a i+=1',
          'if %i% leq %paths_count% goto get_steam_path_list',
          '',
          ':get_steam_path_choose',
          'set "selpath="',
          'set /p "selpath=Aukera: "',
          'set "gamepath="',
          'if defined selpath call set "gamepath=%%path_%selpath%%%"',
          'if defined gamepath exit /b 0',
          'echo Okerreko aukera.',
          'goto get_steam_path_choose',
          '',
          ':add_steam_path',
          'set "base=%~1"',
          'set "base=%base:\\\\=\\%"',
          'if not exist "%base%\\steamapps\\common\\%steamfolder%\\" exit /b 0',
          'set /a paths_count+=1',
          'set "path_%paths_count%=%base%\\steamapps\\common\\%steamfolder%"',
          'exit /b 0',
        ].join('\n');
      }

      function generateBatSetPathManuallyFunction(steamChecked, gogChecked) {
        var example = steamChecked
          ? 'C:\\Program Files (x86)\\Steam\\steamapps\\common\\!steamfolder!'
          : gogChecked
            ? 'C:\\Program Files (x86)\\GOG Galaxy\\Games\\!gogfolder!'
            : 'C:\\Program Files (x86)\\...';
        return [
          ':set_path_manually',
          'setlocal EnableDelayedExpansion',
          'echo Ez da jokoaren karpeta aurkitu. Idatzi eskuz non dagoen.',
          'echo((adb. ' + example + ')',
          'endlocal',
          ':set_path_manually_loop',
          'set "gamepath="',
          'set /p "gamepath=Kokalekua: "',
          'if not defined gamepath goto set_path_manually_retry',
          'set "gamepath=%gamepath:"=%"',
          'if exist "%gamepath%\\" exit /b 0',
          ':set_path_manually_retry',
          'echo Sartutako kokalekua ez da existitzen. Saiatu berriz.',
          'goto set_path_manually_loop',
        ].join('\n');
      }

      function generateBatGetGamePathFunction(steamChecked) {
        var lines = [
          ':get_game_path',
          'set "gamepath=%~1"',
        ];
        if (steamChecked) {
          lines.push('if not defined gamepath call :get_steam_path');
        }
        lines.push('if not defined gamepath call :set_path_manually');
        lines.push('if "%gamepath:~-1%"=="\\" set "gamepath=%gamepath:~0,-1%"');
        lines.push('');
        lines.push('setlocal EnableDelayedExpansion');
        lines.push('echo(Path: !gamepath!');
        lines.push('endlocal');
        lines.push('if defined subdir set "gamepath=%gamepath%\\%subdir%"');
        lines.push('exit /b 0');
        return lines.join('\n');
      }

      function generateBatCreateTempFolderFunction() {
        return [
          ':create_temp_folder',
          'if exist "%tempfolder%" rmdir /s /q "%tempfolder%"',
          'mkdir "%tempfolder%" || exit /b 1',
          'cd /d "%tempfolder%" || exit /b 1',
          'exit /b 0',
        ].join('\n');
      }

      function generateBatHandleErrorFunction() {
        return [
          ':handle_error',
          'echo Huts egin du.',
          'echo Instalazioko fitxategiak ezabatzen...',
          'cd /d "%TEMP%"',
          'if exist "%tempfolder%" rmdir /s /q "%tempfolder%"',
          '',
          ':: Errorea',
          'echo.',
          'echo ✗ ✗ ✗ ✗ ✗ ✗ ✗ ✗ ✗ ✗ ✗ ✗ ✗ ✗ ✗ ✗ ✗ ✗ ✗ ✗ ✗ ✗ ✗ ✗ ✗ ✗ ✗ ✗',
          'echo ✗ ✗ ✗ ✗ ✗ ✗ ✗ ✗ ✗ ✗ ✗ ✗ ✗ ✗ ✗ ✗ ✗ ✗ ✗ ✗ ✗ ✗ ✗ ✗ ✗ ✗ ✗ ✗',
          'echo.',
          'setlocal EnableDelayedExpansion',
          "echo(Arazoren bat gertatu da '!gamename!' jokoaren euskaratzea instalatzean. Saiatu berriro edo idatzi !email! helbidera lagun zaitzadan.",
          'endlocal',
          'echo.',
          'echo Sakatu edozein tekla irteteko...',
          'pause >nul',
          'exit /b 1',
        ].join('\n');
      }

      function generateBatDownloadItzultoolFunction() {
        return [
          ':download_itzultool',
          'echo.',
          'echo ItzulTool deskargatzen...',
          '',
          ':: Deskargatu ItzulTool',
          'curl -fL "https://github.com/ibaios/itzultool/releases/download/v%itzultool_version%/%itzultool_filename%" -o "%itzultool_filename%" || exit /b 1',
          '',
          'echo Deskargatuta.',
          'exit /b 0',
        ].join('\n');
      }

      function generateBatDownloadEmipFunction() {
        var multiLang = radioVal('hizkuntza_galdetu') === 'bai';
        var varName = multiLang ? 'emip_file_%i%_%locale%' : 'emip_file_%i%';
        return [
          ':download_emip',
          'echo.',
          'echo EMIP itzulpen-fitxategiak deskargatzen...',
          '',
          'set "i=0"',
          ':download_emip_loop',
          'if %i% geq %file_count% goto download_emip_end',
          'call set "url=%%' + varName + '%%"',
          'curl -fL "%url%" -o "emip_%i%.emip" || exit /b 1',
          'set /a i+=1',
          'goto download_emip_loop',
          ':download_emip_end',
          '',
          'echo Deskargatuta.',
          'exit /b 0',
        ].join('\n');
      }

      function generateBatApplyEmipFunction() {
        return [
          ':apply_emip',
          'echo.',
          'echo Itzulpena aplikatzen. Honek luze jo dezake...',
          '',
          'set "i=0"',
          ':apply_emip_loop',
          'if %i% geq %file_count% exit /b 0',
          '".\\%itzultool_filename%" applyemip "emip_%i%.emip" "%gamepath%" || exit /b 1',
          'set /a i+=1',
          'goto apply_emip_loop',
        ].join('\n');
      }

      function generateBatDownloadL10nFunction() {
        var multiLang = radioVal('hizkuntza_galdetu') === 'bai';
        var varName = multiLang ? 'l10n_file_%locale%' : 'l10n_file';
        return [
          ':download_l10n',
          'echo.',
          'echo Itzulpen-fitxategia deskargatzen...',
          '',
          'call set "url=%%' + varName + '%%"',
          'curl -fL "%url%" -o "l10n.zip" || exit /b 1',
          '',
          'echo Deskargatuta.',
          'exit /b 0',
        ].join('\n');
      }

      function generateBatApplyL10nFunction() {
        return [
          ':apply_l10n',
          'echo.',
          'echo Itzulpena deskonprimatzen...',
          '',
          'tar -xf "l10n.zip" -C "%gamepath%" || exit /b 1',
          'exit /b 0',
        ].join('\n');
      }

      function generateBatFinalMessageFunction() {
        return [
          ':final_message',
          'echo.',
          'echo Instalazioko fitxategiak ezabatzen...',
          'cd /d "%TEMP%"',
          'rmdir /s /q "%tempfolder%"',
          'echo Eginda.',
          '',
          'echo.',
          'call :print_endascii',
          'echo.',
          'echo ✔  Instalazioa behar bezala burutu da.',
          'setlocal EnableDelayedExpansion',
          "echo(   Orain, '!gamename!' euskaraz izango duzu.",
          'endlocal',
          'exit /b 0',
        ].join('\n');
      }

      form.addEventListener('submit', function () {
        var isWindows = radioVal('sistema') === 'windows';
        var script = isWindows ? generateBatScript() : generateScript();
        var filename = sanitizeGameName(getVal('joko-izena')) + '-eu-instalatzailea' + (isWindows ? '.bat' : '.sh');
        var blob = new Blob([script], { type: isWindows ? 'application/x-bat' : 'text/x-shellscript' });
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url;
        a.download = filename;
        a.click();
        URL.revokeObjectURL(url);
      });

    })();
    </script>

  </body>
</html>
