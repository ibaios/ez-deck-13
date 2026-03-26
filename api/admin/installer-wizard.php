<!DOCTYPE html>
<html lang="eu">
  <head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Instalatzailearen sorgailua</title>

    <link href="https://fonts.googleapis.com/css?family=Raleway&display=swap" rel="stylesheet">
    <link href="https://fonts.googleapis.com/css?family=Roboto&display=swap" rel="stylesheet">
    <link href="https://fonts.googleapis.com/css?family=Roboto+Slab&display=swap" rel="stylesheet">
    <link href="https://fonts.googleapis.com/css?family=Roboto+Condensed&display=swap" rel="stylesheet">
    <link href="https://fonts.googleapis.com/css?family=Cutiva+Mono&display=swap" rel="stylesheet">
    <link href="/main.css?v=20260324" rel="stylesheet">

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
      }

      .url-entry-main {
        display: flex;
        align-items: center;
        gap: 6px;
      }

      .url-entry-main input[type="url"] {
        flex: 1;
        padding: 9px 12px;
        border-radius: 5px;
        font-size: 0.95em;
        font-family: inherit;
        background: rgba(255,255,255,0.07);
        border: 1px solid rgba(255,255,255,0.2);
        color: inherit;
      }

      .url-entry-main input[type="url"]:focus {
        outline: none;
        border-color: rgba(255,255,255,0.5);
      }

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
        padding: 13px 36px;
        font-size: 1.05em;
        border-radius: 8px;
        cursor: pointer;
        font-weight: bold;
        letter-spacing: 0.04em;
        transition: opacity 0.15s;
      }

      .btn-sortu:hover {
        opacity: 0.85;
      }
    </style>
  </head>
  <body>

    <div id="container">

      <form id="wizard-form" onsubmit="return false;">

        <div class="card">

        <h3>Instalazio scripten sortzailea</h3>

        <p class="wizard-intro">Galdera hauei erantzun eta instalazio script-a automatikoki sortuko da.</p>

        <!-- SECTION 1: Oinarrizko datuak -->

          <h4>Oinarrizko datuak</h4>

          <!-- Jokoaren izena -->
          <div class="field">
            <label for="joko-izena">Jokoaren izena</label>
            <input type="text" id="joko-izena" name="joko_izena" placeholder="adib: Nire Jokoa">
          </div>

          <!-- Motorra -->
          <div class="field">
            <label>Zer motor erabilita garatu dute jokoa?</label>
            <div class="radio-group">
              <label class="radio-option">
                <input type="radio" name="motor" value="unity" required>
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
            <input type="email" id="emaila" name="emaila" placeholder="adib: kontaktua@adibidea.eus">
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
              <input type="text" id="steam-karpeta" name="steam_karpeta" placeholder="adib: NireJokoa">
            </div>
          </div>

          <!-- GOG karpeta (conditional) -->
          <div class="conditional" id="gog-karpeta-block">
            <div class="field">
              <label for="gog-karpeta">GOGeko karpetaren izena</label>
              <input type="text" id="gog-karpeta" name="gog_karpeta" placeholder="adib: Nire Jokoa">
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
                <input type="radio" name="hizkuntza_galdetu" value="ez">
                Ez
              </label>
            </div>
          </div>

          <!-- Hizkuntzak zerrenda (conditional on hizkuntza_galdetu = bai) -->
          <div class="conditional" id="hizkuntzak-block">
            <div class="hizkuntzak-block-inner">
              <label>Hizkuntzak</label>
              <div id="hizkuntzak-zerrenda"></div>
              <button type="button" id="hizkuntza-gehitu-btn" class="btn-gehitu">+ Hizkuntza gehitu</button>
            </div>
          </div>

          <!-- Beste bat motor: l10n-url (conditional) -->
          <div class="conditional field" id="beste-itzulpen-block">
            <label>l10n fitxategiaren URLa</label>
            <div id="l10n-url-zerrenda"></div>
            <button type="button" id="l10n-url-gehitu-btn" class="btn-gehitu">+ URL gehitu</button>
          </div>

          <!-- Beste bat motor: deskonprimatu direktorioa (conditional) -->
          <div class="conditional field" id="deskonprimatu-block" style="margin-top: 14px;">
            <label for="deskonprimatu-dir">Itzulpena deskonprimatzeko direktorioa</label>
            <input type="text" id="deskonprimatu-dir" name="deskonprimatu_dir" placeholder="adib: NireJokoa_Data/StreamingAssets">
          </div>

          <!-- data.unity3d (only Unity) -->
          <div class="conditional field" id="unity3d-block">
              <label>Baliabideak data.unity3d fitxategi batean daude?</label>
              <div class="radio-group">
                <label class="radio-option">
                  <input type="radio" name="unity3d" value="bai">
                  Bai
                </label>
                <label class="radio-option">
                  <input type="radio" name="unity3d" value="ez">
                  Ez
                </label>
              </div>
            </div>

            <!-- data.unity3d konprimatuta (only if unity3d = bai) -->
            <div class="conditional field" id="unity3d-konprimatu-block">
                <label>Baliabideen data.unity3d fitxategia konprimatuta dago?</label>
                <div class="radio-group">
                  <label class="radio-option">
                    <input type="radio" name="unity3d_konprimatu" value="bai">
                    Bai
                  </label>
                  <label class="radio-option">
                    <input type="radio" name="unity3d_konprimatu" value="ez">
                    Ez
                  </label>
                </div>
          </div>

          <!-- Unity EMIP (conditional) -->
          <div class="conditional field" id="emip-block">
            <label>EMIP fitxategiaren URLa</label>
            <div id="emip-url-zerrenda"></div>
            <button type="button" id="emip-url-gehitu-btn" class="btn-gehitu">+ URL gehitu</button>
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

        <!-- SECTION 5: Unity ekintzak (conditional, TBD) -->
         <h4>Ekintzak</h4>
        <div id="unity-ekintzak-block">

          <p style="margin: 0; opacity: 0.6; font-size: 0.9em; font-style: italic;">
            Laster definituko da atal hau.
          </p>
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

      // ── Language list ────────────────────────────────────────────────────

      var hizkuntzak = [
        { kod: 'es', izen: 'Gaztelania' },
        { kod: 'fr', izen: 'Frantsesa' }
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
          kodInput.placeholder = 'kod';
          kodInput.value = h.kod;
          kodInput.addEventListener('input', (function (idx) {
            return function () {
              hizkuntzak[idx].kod = this.value;
              renderAllUrlEntries();
            };
          })(i));

          var izenInput = document.createElement('input');
          izenInput.type = 'text';
          izenInput.className = 'izen-input';
          izenInput.placeholder = 'izena';
          izenInput.value = h.izen;
          izenInput.addEventListener('input', (function (idx) {
            return function () { hizkuntzak[idx].izen = this.value; };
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
        hizkuntzak.push({ kod: '', izen: '' });
        renderHizkuntzak();
        renderAllUrlEntries();
      });

      // ── URL entry lists ──────────────────────────────────────────────────

      var emipUrls = [''];
      var l10nUrls = [''];

      function renderAllUrlEntries() {
        renderUrlSection('emip-url-zerrenda', emipUrls, 'emip_url', '.emip');
        renderUrlSection('l10n-url-zerrenda', l10nUrls, 'l10n_url', '.tar.xz');
      }

      function renderUrlSection(containerId, urlsArr, nameBase, ext) {
        var container = document.getElementById(containerId);
        var multiLang = radioVal('hizkuntza_galdetu') === 'bai';

        container.innerHTML = '';
        urlsArr.forEach(function (val, i) {
          var entry = document.createElement('div');
          entry.className = 'url-entry';

          // Main row: [input] [-es.ext] [✕]
          var main = document.createElement('div');
          main.className = 'url-entry-main';

          var inp = document.createElement('input');
          inp.type = 'url';
          inp.name = nameBase + '_' + i;
          inp.placeholder = 'https://...';
          inp.value = val;

          var kenduBtn = document.createElement('button');
          kenduBtn.type = 'button';
          kenduBtn.className = 'btn-kendu';
          kenduBtn.textContent = '✕';
          kenduBtn.disabled = urlsArr.length <= 1;

          main.appendChild(inp);

          if (multiLang) {
            var firstSuffix = document.createElement('span');
            firstSuffix.className = 'url-suffix';
            firstSuffix.textContent = '-' + (hizkuntzak[0] && hizkuntzak[0].kod || '?') + ext;
            main.appendChild(firstSuffix);
          }

          main.appendChild(kenduBtn);
          entry.appendChild(main);

          // Preview lines for languages 2..n
          if (multiLang) {
            var previews = document.createElement('div');
            previews.className = 'url-entry-previews';

            hizkuntzak.slice(1).forEach(function (h) {
              var line = document.createElement('span');
              line.className = 'url-preview-line';
              line.textContent = '+ ' + (inp.value || '...') + '-' + (h.kod || '?') + ext;
              previews.appendChild(line);
            });

            // Update previews live as user types
            inp.addEventListener('input', (function (previewsEl, entryIdx) {
              return function () {
                urlsArr[entryIdx] = this.value;
                updatePreviews(previewsEl, this.value, ext);
              };
            })(previews, i));

            entry.appendChild(previews);
          }

          // Remove button handler (after previews are set up)
          kenduBtn.addEventListener('click', (function (idx) {
            return function () {
              if (urlsArr.length > 1) {
                urlsArr.splice(idx, 1);
                renderUrlSection(containerId, urlsArr, nameBase, ext);
              }
            };
          })(i));

          // Plain input handler when not multi-lang
          if (!multiLang) {
            inp.addEventListener('input', (function (idx) {
              return function () { urlsArr[idx] = this.value; };
            })(i));
          }

          container.appendChild(entry);
        });
      }

      function updatePreviews(previewsEl, baseVal, ext) {
        var lines = previewsEl.querySelectorAll('.url-preview-line');
        hizkuntzak.slice(1).forEach(function (h, j) {
          if (lines[j]) {
            lines[j].textContent = '+ ' + (baseVal || '...') + '-' + (h.kod || '?') + ext;
          }
        });
      }

      document.getElementById('emip-url-gehitu-btn').addEventListener('click', function () {
        emipUrls.push('');
        renderUrlSection('emip-url-zerrenda', emipUrls, 'emip_url', '.emip');
      });

      document.getElementById('l10n-url-gehitu-btn').addEventListener('click', function () {
        l10nUrls.push('');
        renderUrlSection('l10n-url-zerrenda', l10nUrls, 'l10n_url', '.tar.xz');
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
        document.getElementById('denda-gog').checked   ? show('gog-karpeta-block')   : hide('gog-karpeta-block');
      }

      // ── Motor ────────────────────────────────────────────────────────────

      form.querySelectorAll('input[name="motor"]').forEach(function (el) {
        el.addEventListener('change', updateMotor);
      });
      function updateMotor() {
        var val = radioVal('motor');
        if (val === 'unity') {
          hide('beste-itzulpen-block');
          hide('deskonprimatu-block');
          show('unity3d-block');
          show('emip-block');
          show('unity-ekintzak-block');
        } else if (val === 'beste') {
          show('beste-itzulpen-block');
          show('deskonprimatu-block');
          hide('unity3d-block');
          hide('unity3d-konprimatu-block');
          hide('emip-block');
          hide('unity-ekintzak-block');
        } else {
          hide('beste-itzulpen-block');
          hide('deskonprimatu-block');
          hide('unity3d-block');
          hide('unity3d-konprimatu-block');
          hide('emip-block');
          hide('unity-ekintzak-block');
        }
      }

      // ── unity3d → unity3d konprimatu ─────────────────────────────────────

      form.querySelectorAll('input[name="unity3d"]').forEach(function (el) {
        el.addEventListener('change', function () {
          radioVal('unity3d') === 'bai' ? show('unity3d-konprimatu-block') : hide('unity3d-konprimatu-block');
        });
      });

      // ── ASCII art checkboxes ─────────────────────────────────────────────

      document.getElementById('ascii-hasiera-check').addEventListener('change', function () {
        this.checked ? document.getElementById('ascii-hasiera-block').classList.add('visible')
                     : document.getElementById('ascii-hasiera-block').classList.remove('visible');
      });
      document.getElementById('ascii-amaiera-check').addEventListener('change', function () {
        this.checked ? document.getElementById('ascii-amaiera-block').classList.add('visible')
                     : document.getElementById('ascii-amaiera-block').classList.remove('visible');
      });

      // ── Initial render ───────────────────────────────────────────────────

      renderAllUrlEntries();

    })();
    </script>

  </body>
</html>
