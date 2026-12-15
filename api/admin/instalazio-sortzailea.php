<!DOCTYPE html>
<html lang="eu">
  <head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Instalazio scripten sortzailea</title>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@100..125,600..800&family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;600&display=swap">
    <link rel="stylesheet" href="admin.css?v=5">
  </head>
  <body>

    <nav class="topnav" aria-label="Administrazioa">
      <div class="wrap">
        <a class="brand" href="jokoak.php">Ez Deck <span>13</span><small>admin</small></a>
        <ul>
          <li><a href="jokoak.php">Jokoak</a></li>
          <li><a href="hub.php">Hubak</a></li>
          <li><a href="instalazio-sortzailea.php" aria-current="page">Script sortzailea</a></li>
          <li><a href="egitekoak.php">Egitekoak</a></li>
          <li><a href="estatistikak.php">Estatistikak</a></li>
        </ul>
      </div>
    </nav>

    <header class="page-head">
      <div class="wrap">
        <p class="eyebrow">Administrazioa · scriptak</p>
        <h1>Instalazio scripten sortzailea</h1>
        <p class="wizard-intro">Erantzun galdera hauei, eta <span id="sistema-izena">GNU/Linux + Steam Deck + Gailu mugikorrak (ARM)</span> sistemetan erabiltzeko instalazio scripta sortuko da automatikoki.</p>
      </div>
    </header>

    <main class="wrap">

      <form id="wizard-form" class="wizard" onsubmit="return false;">

        <!-- 1: Sistema eragilea -->
        <section class="card step">
          <h2><span class="step-num">1</span> Sistema eragilea</h2>

          <div class="field">
            <label>Zer sistematarako sortu nahi duzu instalatzailea?</label>
            <div class="radio-group">
              <label class="radio-option">
                <input type="radio" name="sistema" value="linux" required checked>
                GNU/Linux + Steam Deck + Gailu mugikorrak (ARM)
              </label>
              <label class="radio-option">
                <input type="radio" name="sistema" value="windows">
                Windows
              </label>
            </div>
          </div>
        </section>

        <!-- 2: Oinarrizko datuak -->
        <section class="card step">
          <h2><span class="step-num">2</span> Oinarrizko datuak</h2>

          <div class="field">
            <label for="joko-izena">Jokoaren izena</label>
            <input type="text" id="joko-izena" name="joko_izena" placeholder="adb. Nire Jokoa">
          </div>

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

          <div class="row">
            <div class="field">
              <label for="itzultzailea">Itzulpenaren egilea</label>
              <input type="text" id="itzultzailea" name="itzultzailea">
            </div>
            <div class="field">
              <label for="emaila">Harremanetarako email helbidea</label>
              <input type="email" id="emaila" name="emaila" placeholder="adb. kontaktua@adibidea.eus">
            </div>
          </div>
        </section>

        <!-- 3: Dendak -->
        <section class="card step">
          <h2><span class="step-num">3</span> Dendak</h2>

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
              <label class="store-option">
                <input type="checkbox" name="denda_itchio" id="denda-itchio" value="1">
                itch.io
              </label>
              <label class="store-option">
                <input type="checkbox" name="denda_epic" id="denda-epic" value="1">
                Epic Games
              </label>
            </div>
            <p class="hint">Lehen dendan idazten dena gainerakoetara kopiatzen da, eskuz aldatu ez badira. Linuxen, GOGeko azpikarpetak <code>game/</code> du aurretik.</p>
          </div>

          <div class="conditional" id="steam-karpeta-block">
            <div class="row">
              <div class="field">
                <label for="steam-karpeta">Steameko karpetaren izena</label>
                <input type="text" id="steam-karpeta" name="steam_karpeta" placeholder="adb. NireJokoa">
              </div>
              <div class="field">
                <label for="steam-subdir">Steameko jokoko datuen azpikarpeta</label>
                <input type="text" id="steam-subdir" name="steam_subdir" placeholder="adb. NireJokoa_Data">
              </div>
            </div>
          </div>

          <div class="conditional" id="gog-karpeta-block">
            <div class="row">
              <div class="field">
                <label for="gog-karpeta">GOGeko karpetaren izena</label>
                <input type="text" id="gog-karpeta" name="gog_karpeta" placeholder="adb. NireJokoa">
              </div>
              <div class="field">
                <label for="gog-subdir">GOGeko jokoko datuen azpikarpeta</label>
                <input type="text" id="gog-subdir" name="gog_subdir" placeholder="adb. NireJokoa_Data">
              </div>
            </div>
          </div>

          <div class="conditional" id="itchio-karpeta-block">
            <div class="row">
              <div class="field">
                <label for="itchio-karpeta">itch.io-ko karpetaren izena</label>
                <input type="text" id="itchio-karpeta" name="itchio_karpeta" placeholder="adb. NireJokoa">
              </div>
              <div class="field">
                <label for="itchio-subdir">itch.io-ko jokoko datuen azpikarpeta</label>
                <input type="text" id="itchio-subdir" name="itchio_subdir" placeholder="adb. NireJokoa_Data">
              </div>
            </div>
          </div>

          <div class="conditional" id="epic-karpeta-block">
            <div class="row">
              <div class="field">
                <label for="epic-karpeta">Epic Gameseko karpetaren izena</label>
                <input type="text" id="epic-karpeta" name="epic_karpeta" placeholder="adb. NireJokoa">
              </div>
              <div class="field">
                <label for="epic-subdir">Epic Gameseko jokoko datuen azpikarpeta</label>
                <input type="text" id="epic-subdir" name="epic_subdir" placeholder="adb. NireJokoa_Data">
              </div>
            </div>
          </div>
        </section>

        <!-- 4: Itzulpena -->
        <section class="card step">
          <h2><span class="step-num">4</span> Itzulpena</h2>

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

          <div class="conditional" id="hizkuntzak-block">
            <div class="hizkuntzak-block-inner">
              <label>Hizkuntzak</label>
              <div id="hizkuntzak-zerrenda"></div>
              <button type="button" id="hizkuntza-gehitu-btn" class="btn-gehitu">+ Gehitu hizkuntza</button>
            </div>
          </div>

          <div class="conditional field" id="beste-itzulpen-block">
            <label>Itzulpenaren ZIP fitxategia</label>
            <div id="l10n-url-zerrenda"></div>
          </div>

          <div class="conditional field" id="emip-block">
            <label>EMIP fitxategiak</label>
            <div id="emip-url-zerrenda"></div>
            <button type="button" id="emip-url-gehitu-btn" class="btn-gehitu">+ Gehitu fitxategia</button>
          </div>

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
        </section>

        <!-- 5: ASCII artea -->
        <section class="card step">
          <h2><span class="step-num">5</span> ASCII artea <span class="optional">aukerakoa</span></h2>

          <div class="field">
            <label class="checkbox-label">
              <input type="checkbox" id="ascii-hasiera-check" name="ascii_hasiera_aktibo" value="1">
              Hasierako ASCII artea
            </label>
            <div class="ascii-block" id="ascii-hasiera-block">
              <textarea name="ascii_hasiera" placeholder="Idatzi ASCII artea hemen..."></textarea>
            </div>
          </div>

          <div class="field">
            <label class="checkbox-label">
              <input type="checkbox" id="ascii-amaiera-check" name="ascii_amaiera_aktibo" value="1">
              Amaierako ASCII artea
            </label>
            <div class="ascii-block" id="ascii-amaiera-block">
              <textarea name="ascii_amaiera" placeholder="Idatzi ASCII artea hemen..."></textarea>
            </div>
          </div>
        </section>

        <div class="submit-area">
          <button type="submit" class="btn btn-primary btn-sortu">Sortu instalatzailea</button>
          <p class="hint">Scripta zure nabigatzailean sortzen da eta zuzenean deskargatzen da (.sh edo .bat).</p>
        </div>

      </form>

    </main>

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

      // Store keys, in the order the scripts look for them. They also name
      // the script variables: <key>folder and <key>subdir.
      var STORES = ['steam', 'gog', 'itchio', 'epic'];

      function storeChecked(s) { return document.getElementById('denda-' + s).checked; }
      function checkedStores() { return STORES.filter(storeChecked); }
      // With a single store the script does not ask (and takes no argument):
      // that store is set directly
      function storeAsked() { return checkedStores().length > 1; }
      function singleStore() { var c = checkedStores(); return c.length === 1 ? c[0] : null; }

      // GOG's Linux installers put the game files in a "game" folder, so on
      // Linux the GOG subdirectory always starts with it.
      function subdirPrefix(s) {
        return s === 'gog' && radioVal('sistema') === 'linux' ? 'game/' : '';
      }
      function stripSubdirPrefix(s, value) {
        var p = subdirPrefix(s);
        return p && value.indexOf(p) === 0 ? value.slice(p.length) : value;
      }

      STORES.forEach(function (s) {
        document.getElementById('denda-' + s).addEventListener('change', updateDendak);

        // Copy helper: what is typed in the first checked store goes to the
        // other stores' same field, unless that field was edited by hand
        // (clearing a field, or leaving only its prefix, makes it follow the
        // first store again). Subdirectories keep each store's prefix.
        ['karpeta', 'subdir'].forEach(function (field) {
          document.getElementById(s + '-' + field).addEventListener('input', function () {
            var prefix = field === 'subdir' ? subdirPrefix(s) : '';
            this.dataset.manual = this.value !== '' && this.value !== prefix ? '1' : '';
            if (checkedStores()[0] !== s) return;
            var value = field === 'subdir' ? stripSubdirPrefix(s, this.value) : this.value;
            STORES.forEach(function (other) {
              if (other === s) return;
              var el = document.getElementById(other + '-' + field);
              if (el.dataset.manual) return;
              el.value = (field === 'subdir' ? subdirPrefix(other) : '') + value;
            });
          });
        });
      });

      // Adds or removes the GOG prefix when the system changes, unless the
      // GOG subdirectory was edited by hand.
      function updateGogSubdirPrefix(oldPrefix) {
        var el = document.getElementById('gog-subdir');
        if (el.dataset.manual) return;
        var value = oldPrefix && el.value.indexOf(oldPrefix) === 0 ? el.value.slice(oldPrefix.length) : el.value;
        el.value = subdirPrefix('gog') + value;
      }

      function updateDendak() {
        STORES.forEach(function (s) {
          storeChecked(s) ? show(s + '-karpeta-block') : hide(s + '-karpeta-block');
        });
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
      var gogSubdirPrefix = '';
      function updateSistema() {
        var izenak = { linux: 'GNU/Linux + Steam Deck + Gailu mugikorrak (ARM)', windows: 'Windows' };
        document.getElementById('sistema-izena').textContent = izenak[radioVal('sistema')] || izenak.linux;
        updateGogSubdirPrefix(gogSubdirPrefix);
        gogSubdirPrefix = subdirPrefix('gog');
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
        var isUnity = radioVal('motor') === 'unity';
        var isBeste = radioVal('motor') === 'beste';
        var hizkuntzaGaldetu = radioVal('hizkuntza_galdetu') === 'bai';

        lines.push('#!/usr/bin/env bash');
        lines.push('');

        lines.push('gamename=' + bashQuote(getVal('joko-izena')));
        lines.push('author=' + bashQuote(getVal('itzultzailea')));
        lines.push('email=' + bashQuote(getVal('emaila')));
        lines.push('');

        var storeLines = generateStoreVars(function (name, val) { return name + '=' + bashQuote(val); });
        if (storeLines) {
          lines.push(storeLines);
          lines.push('');
        }

        if (isUnity) {
          // The file name (x64 or arm64) is chosen at run time, in download_itzultool
          lines.push('itzultool_version=0.5');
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
        if (isCompressed()) {
          lines.push(generateChooseCompressFunction());
          lines.push('');
        }
        if (storeAsked()) {
          lines.push(generateChooseStoreFunction());
          lines.push('');
        }
        checkedStores().forEach(function (s) {
          lines.push(s === 'steam' ? generateGetSteamPathFunction() : generateGetStorePathFunction(s));
          lines.push('');
        });
        lines.push(generateSetPathManuallyFunction());
        lines.push('');
        lines.push(generateGetGamePathFunction());
        lines.push('');
        lines.push(generateCreateTempFolderFunction());
        lines.push('');
        lines.push(generateHandleErrorFunction());
        if (isUnity) {
          lines.push('');
          lines.push(generateDownloadItzultoolFunction());
          lines.push('');
          lines.push(generateDownloadEmipFunction());
          if (unity3dSteps().indexOf('decompress_assets') !== -1) {
            lines.push('');
            lines.push(generateDecompressAssetsFunction());
          }
          if (unity3dSteps().indexOf('extract_assets') !== -1) {
            lines.push('');
            lines.push(generateExtractAssetsFunction());
          }
          lines.push('');
          lines.push(generateApplyEmipFunction());
          if (afterEmipSteps().indexOf('replace_assets') !== -1) {
            lines.push('');
            lines.push(generateReplaceAssetsFunction());
          }
          if (afterEmipSteps().indexOf('compress_assets') !== -1) {
            lines.push('');
            lines.push(generateCompressAssetsFunction());
          }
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

        // Only the questions the script asks take an argument, in this order
        var argN = 0;
        if (hizkuntzaGaldetu) {
          lines.push('');
          lines.push('choose_overridden_lang "${' + (++argN) + ':-}"');
        }
        if (isCompressed()) {
          lines.push('');
          lines.push('choose_whether_compress "${' + (++argN) + ':-}"');
        }
        if (storeAsked()) {
          lines.push('');
          lines.push('choose_store "${' + (++argN) + ':-}"');
        } else if (singleStore()) {
          lines.push('');
          lines.push('store=' + singleStore());
        }
        lines.push('');
        lines.push('get_game_path "${' + (++argN) + ':-}"');
        lines.push('');
        lines.push('create_temp_folder');
        if (isUnity) {
          lines.push('');
          lines.push('download_itzultool');
          lines.push('');
          lines.push('download_emip');
          unity3dSteps().forEach(function (step) {
            lines.push('');
            lines.push(step);
          });
          lines.push('');
          lines.push('apply_emip');
          afterEmipSteps().forEach(function (step) {
            lines.push('');
            lines.push(step);
          });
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
          '                base=$(echo "$line" | cut -d \'"\' -f 4)',
          '                optpath="$base/steamapps/common/$steamfolder"',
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

      // ── Stores: folders, subdirectories and where to look (bash and .bat) ──

      // Default install folders, searched for <key>folder when the user picks
      // that store. Steam has its own search (libraryfolders.vdf).
      var STORE_INFO = {
        steam: {
          label: 'Steam',
          exampleLinux: '/home/erabiltzailea/.steam/steam/steamapps/common/$steamfolder',
          exampleBat: 'C:\\Program Files (x86)\\Steam\\steamapps\\common\\!steamfolder!',
        },
        gog: {
          label: 'GOG',
          linux: ['$HOME/Games/Heroic', '$HOME/GOG Games'],
          bat: ['%ProgramFiles(x86)%\\GOG Galaxy\\Games', 'C:\\GOG Games'],
          exampleLinux: '/home/erabiltzailea/Games/Heroic/$gogfolder',
          exampleBat: 'C:\\Program Files (x86)\\GOG Galaxy\\Games\\!gogfolder!',
        },
        itchio: {
          label: 'itch.io',
          linux: ['$HOME/.config/itch/apps', '$HOME/.var/app/io.itch.itch/config/itch/apps'],
          bat: ['%APPDATA%\\itch\\apps'],
          exampleLinux: '/home/erabiltzailea/.config/itch/apps/$itchiofolder',
          exampleBat: '!APPDATA!\\itch\\apps\\!itchiofolder!',
        },
        epic: {
          label: 'Epic Games',
          linux: ['$HOME/Games/Heroic'],
          bat: ['%ProgramFiles%\\Epic Games'],
          exampleLinux: '/home/erabiltzailea/Games/Heroic/$epicfolder',
          exampleBat: 'C:\\Program Files\\Epic Games\\!epicfolder!',
        },
      };

      // <key>folder and <key>subdir for each checked store
      function generateStoreVars(assign) {
        var lines = [];
        checkedStores().forEach(function (s) {
          lines.push(assign(s + 'folder', getVal(s + '-karpeta')));
          lines.push(assign(s + 'subdir', getVal(s + '-subdir')));
        });
        return lines.join('\n');
      }

      // Options of the store question: the checked stores, then "beste"
      function storeOptions() {
        return checkedStores().map(function (s) { return { key: s, label: STORE_INFO[s].label }; })
          .concat([{ key: 'beste', label: 'Beste bat' }]);
      }

      function storeRangeStr() {
        var opts = storeOptions();
        return opts.length === 2 ? '1 (' + opts[0].label + ') edo 2 (' + opts[1].label + ')' : '1-' + opts.length;
      }

      // With "Beste bat" no subdirectory is added: the user types the folder
      // the files go to. Hint it with a store's subdirectory, if there is one.
      function dataSubdirHint() {
        var s = checkedStores().filter(function (k) { return getVal(k + '-subdir') !== ''; })[0];
        return s ? getVal(s + '-subdir') : '';
      }

      function generateChooseStoreFunction() {
        var opts = storeOptions();
        var rangeStr = storeRangeStr();
        var ifCond = opts.map(function (o) { return '"$1" == "' + o.key + '"'; }).join(' || ');
        var promptLines = ['Zein dendatan erosi duzu jokoa?'];
        opts.forEach(function (o, i) {
          promptLines.push('            ' + (i + 1) + ': ' + o.label);
        });
        promptLines.push('            (idatzi ' + rangeStr + ' eta sakatu SARTU tekla)');
        promptLines.push('            ');
        var caseLines = opts.map(function (o, i) {
          return '                ' + (i + 1) + ' ) store=' + o.key + '; break;;';
        });
        return [
          'choose_store() {',
          '    if [[ ' + ifCond + ' ]]; then',
          '        store="$1"',
          '    else',
          '        while true; do',
          '            read -p "' + promptLines.join('\n') + '" d',
          '            case $d in',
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

      // get_gog_path, get_itchio_path, get_epic_path: the store's default folders
      function generateGetStorePathFunction(s) {
        var info = STORE_INFO[s];
        var candidates = info.linux.map(function (base) { return '"' + base + '/$' + s + 'folder"'; });
        return [
          'get_' + s + '_path() {',
          '    echo "' + info.label.toUpperCase() + ' dendako jokoaren instalazioa bilatzen..."',
          '    if [[ -z "$' + s + 'folder" ]]; then',
          '        return',
          '    fi',
          '    for optpath in ' + candidates.join(' ') + '; do',
          '        if [[ -d "$optpath" ]]; then',
          '            path="$optpath"',
          '            return',
          '        fi',
          '    done',
          '}',
        ].join('\n');
      }

      function generateSetPathManuallyFunction() {
        var hint = dataSubdirHint();
        var lines = [
          'set_path_manually() {',
          '    message="Ez da jokoaren karpeta aurkitu. Idatzi eskuz non dagoen."',
          '    case $store in',
        ];
        checkedStores().forEach(function (s) {
          lines.push('        ' + s + ') example="' + STORE_INFO[s].exampleLinux + '" ;;');
        });
        lines.push(
          '        *)',
          '            message="Idatzi ' + (hint ? 'jokoaren datuen karpeta' : 'jokoaren karpeta') + ' non dagoen."',
          '            example=/home/erabiltzailea/...' + (hint ? '/' + bashQuote(hint) : ''),
          '            ;;',
          '    esac',
          '    read -p "$message',
          '    (adb. $example)',
          '    Kokalekua: " path',
          '    while [[ ! -d "$path" ]]; do',
          '        read -p "Sartutako kokalekua ez da existitzen. Saiatu berriz.',
          '        (adb. $example)',
          '        Kokalekua: " path',
          '    done',
          '}'
        );
        return lines.join('\n');
      }

      function generateGetGamePathFunction() {
        var stores = checkedStores();
        var lines = [
          'get_game_path() {',
          '    path="$1"',
          '    paths=()',
          '    subdir=""',
          '',
        ];
        if (stores.length) {
          lines.push('    case $store in');
          stores.forEach(function (s) {
            lines.push('        ' + s + ') subdir="$' + s + 'subdir" ;;');
          });
          lines.push('    esac', '');
        }
        lines.push('    if [[ -z "$path" ]]; then');
        if (stores.length) {
          lines.push('        case $store in');
          stores.forEach(function (s) {
            lines.push('            ' + s + ') get_' + s + '_path ;;');
          });
          lines.push('        esac');
          lines.push('        if [[ -z "$path" ]]; then');
          lines.push('            set_path_manually');
          lines.push('        fi');
        } else {
          lines.push('        set_path_manually');
        }
        lines.push(
          '    fi',
          '',
          '    echo "Path: $path"',
          '    if [[ -n "$subdir" ]]; then',
          '        path="$path/$subdir"',
          '    fi',
          '}'
        );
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
          '    # Sistemaren arkitekturarako ItzulTool bertsioa',
          '    case "$(uname -m)" in',
          '        x86_64|amd64) itzultool_arch=linux-x64 ;;',
          '        aarch64|arm64) itzultool_arch=linux-arm64 ;;',
          '        *)',
          '            echo "Sistemaren arkitektura ($(uname -m)) ez da onartzen."',
          '            ok=0',
          '            ;;',
          '    esac',
          '',
          '    handle_error',
          '',
          '    itzultool_filename=itzultool-runtime-"$itzultool_version"-"$itzultool_arch"',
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

      // data.unity3d: baliabideak fitxategi bakarrean daude / konprimatuta dago
      function unity3dSteps() {
        var steps = [];
        if (radioVal('motor') !== 'unity' || radioVal('unity3d') !== 'bai') return steps;
        if (isCompressed()) steps.push('decompress_assets');
        steps.push('extract_assets');
        return steps;
      }

      // apply_emip ondoren: baliabideak bundlera itzuli, eta nahi bada konprimatu
      function afterEmipSteps() {
        var steps = [];
        if (radioVal('motor') !== 'unity' || radioVal('unity3d') !== 'bai') return steps;
        steps.push('replace_assets');
        if (isCompressed()) steps.push('compress_assets');
        return steps;
      }

      // Lantzen den bundlea: deskonprimatutakoa, konprimatuta bazegoen
      function unity3dFile() {
        return isCompressed() ? 'data.unity3d.decomp' : 'data.unity3d';
      }

      function generateReplaceAssetsFunction() {
        return [
          'replace_assets() {',
          '    echo ""',
          '    echo "Baliabideak bundlean ordezkatzen..."',
          '',
          '    ./"$itzultool_filename" replaceassets "$path"/' + unity3dFile() + ' "$path"/resources.assets || ok=0',
          '',
          '    handle_error',
          '}',
        ].join('\n');
      }

      function generateBatReplaceAssetsFunction() {
        return [
          ':replace_assets',
          'echo.',
          'echo Baliabideak bundlean ordezkatzen...',
          '',
          '".\\%itzultool_filename%" replaceassets "%gamepath%\\' + unity3dFile() + '" "%gamepath%\\resources.assets" || exit /b 1',
          'exit /b 0',
        ].join('\n');
      }

      function isCompressed() {
        return radioVal('motor') === 'unity' && radioVal('unity3d') === 'bai' && radioVal('unity3d_konprimatu') === 'bai';
      }

      function generateChooseCompressFunction() {
        return [
          'choose_whether_compress() {',
          '    if [[ "$1" == "true" || "$1" == "false" ]]; then',
          '        compress="$1"',
          '    else',
          '        # Aukeratu bundlea konprimatu edo ez',
          '        while true; do',
          '            read -p "Amaieran bundlea konprimatu? Diskoan leku gutxiago hartuko du, baina konprimatzeko prozesua motela da (5min inguru).',
          '            1: Bai',
          '            2: Ez',
          '            (idatzi 1 edo 2 eta sakatu SARTU tekla)',
          '            " c',
          '            case $c in',
          '                1 ) compress=true; break;;',
          '                2 ) compress=false; break;;',
          '                * ) echo "',
          '                OKERREKO AUKERA. Idatzi 1 (BAI) edo 2 (EZ) eta sakatu SARTU tekla.',
          '                ";;',
          '            esac',
          '        done',
          '    fi',
          '}',
        ].join('\n');
      }

      function generateCompressAssetsFunction() {
        return [
          'compress_assets() {',
          '    if [[ "$compress" == true ]]; then',
          '        echo ""',
          '        echo "Baliabideak konprimatzen. Honek luze jo dezake (5min inguru)..."',
          '',
          '        ./"$itzultool_filename" compress "$path"/data.unity3d.decomp "$path"/data.unity3d || ok=0',
          '',
          '        handle_error',
          '',
          '        rm "$path"/data.unity3d.decomp || ok=0',
          '    else',
          '        mv "$path"/data.unity3d.decomp "$path"/data.unity3d || ok=0',
          '    fi',
          '',
          '    handle_error',
          '}',
        ].join('\n');
      }

      function generateDecompressAssetsFunction() {
        return [
          'decompress_assets() {',
          '    echo ""',
          '    echo "Baliabideak deskonprimatzen..."',
          '',
          '    ./"$itzultool_filename" decompress "$path"/data.unity3d || ok=0',
          '',
          '    handle_error',
          '}',
        ].join('\n');
      }

      function generateExtractAssetsFunction() {
        return [
          'extract_assets() {',
          '    echo ""',
          '    echo "Baliabideak ateratzen..."',
          '',
          '    ./"$itzultool_filename" extractassets "$path"/' + unity3dFile() + ' resources.assets || ok=0',
          '',
          '    handle_error',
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

        var storeLines = generateStoreVars(batSet);
        if (storeLines) {
          lines.push(storeLines);
          lines.push('');
        }

        if (isUnity) {
          lines.push('set "itzultool_version=0.5"');
          lines.push('set "itzultool_filename=itzultool-runtime-%itzultool_version%-win-x64.exe"');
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

        // Only the questions the script asks take an argument, in this order
        var argN = 0;
        if (hizkuntzaGaldetu) {
          lines.push('');
          lines.push('call :choose_overridden_lang "%~' + (++argN) + '"');
        }
        if (isCompressed()) {
          lines.push('');
          lines.push('call :choose_whether_compress "%~' + (++argN) + '"');
        }
        if (storeAsked()) {
          lines.push('');
          lines.push('call :choose_store "%~' + (++argN) + '"');
        } else if (singleStore()) {
          lines.push('');
          lines.push('set "store=' + singleStore() + '"');
        }
        lines.push('');
        lines.push('call :get_game_path "%~' + (++argN) + '"');
        var steps = ['create_temp_folder'];
        if (isUnity) {
          steps = steps.concat(['download_itzultool', 'download_emip'], unity3dSteps(), ['apply_emip'], afterEmipSteps());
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
        if (isCompressed()) {
          lines.push(generateBatChooseCompressFunction());
          lines.push('');
        }
        if (storeAsked()) {
          lines.push(generateBatChooseStoreFunction());
          lines.push('');
        }
        checkedStores().forEach(function (s) {
          lines.push(s === 'steam' ? generateBatGetSteamPathFunction() : generateBatGetStorePathFunction(s));
          lines.push('');
        });
        lines.push(generateBatSetPathManuallyFunction());
        lines.push('');
        lines.push(generateBatGetGamePathFunction());
        lines.push('');
        lines.push(generateBatCreateTempFolderFunction());
        lines.push('');
        lines.push(generateBatHandleErrorFunction());
        if (isUnity) {
          lines.push('');
          lines.push(generateBatDownloadItzultoolFunction());
          lines.push('');
          lines.push(generateBatDownloadEmipFunction());
          if (unity3dSteps().indexOf('decompress_assets') !== -1) {
            lines.push('');
            lines.push(generateBatDecompressAssetsFunction());
          }
          if (unity3dSteps().indexOf('extract_assets') !== -1) {
            lines.push('');
            lines.push(generateBatExtractAssetsFunction());
          }
          lines.push('');
          lines.push(generateBatApplyEmipFunction());
          if (afterEmipSteps().indexOf('replace_assets') !== -1) {
            lines.push('');
            lines.push(generateBatReplaceAssetsFunction());
          }
          if (afterEmipSteps().indexOf('compress_assets') !== -1) {
            lines.push('');
            lines.push(generateBatCompressAssetsFunction());
          }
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

      function generateBatChooseStoreFunction() {
        var opts = storeOptions();
        var rangeStr = storeRangeStr();
        var lines = [
          ':choose_store',
          'set "store="',
        ];
        opts.forEach(function (o) {
          lines.push('if /i "%~1"=="' + o.key + '" set "store=' + o.key + '"');
        });
        lines.push('if defined store exit /b 0');
        lines.push('');
        lines.push(':choose_store_loop');
        lines.push('echo Zein dendatan erosi duzu jokoa?');
        opts.forEach(function (o, i) {
          lines.push(batEcho('    ' + (i + 1) + ': ' + o.label));
        });
        lines.push(batEcho('    (idatzi ' + rangeStr + ' eta sakatu SARTU tekla)'));
        lines.push('set "d="');
        lines.push('set /p "d="');
        opts.forEach(function (o, i) {
          lines.push('if "%d%"=="' + (i + 1) + '" set "store=' + o.key + '"');
        });
        lines.push('if defined store exit /b 0');
        lines.push('echo.');
        lines.push(batEcho('OKERREKO AUKERA. Idatzi ' + rangeStr + ' eta sakatu SARTU tekla.'));
        lines.push('echo.');
        lines.push('goto choose_store_loop');
        return lines.join('\n');
      }

      // :get_gog_path, :get_itchio_path, :get_epic_path: the store's default folders
      function generateBatGetStorePathFunction(s) {
        var info = STORE_INFO[s];
        var lines = [
          ':get_' + s + '_path',
          'echo ' + info.label.toUpperCase() + ' dendako jokoaren instalazioa bilatzen...',
          'if not defined ' + s + 'folder exit /b 0',
        ];
        info.bat.forEach(function (base) {
          var dir = base + '\\%' + s + 'folder%';
          lines.push('if not defined gamepath if exist "' + dir + '\\" set "gamepath=' + dir + '"');
        });
        lines.push('exit /b 0');
        return lines.join('\n');
      }

      function generateBatSetPathManuallyFunction() {
        var hint = dataSubdirHint();
        var lines = [
          ':set_path_manually',
          'setlocal EnableDelayedExpansion',
          batSet('message', 'Idatzi ' + (hint ? 'jokoaren datuen karpeta' : 'jokoaren karpeta') + ' non dagoen.'),
          batSet('example', 'C:\\...' + (hint ? '\\' + hint : '')),
        ];
        checkedStores().forEach(function (s) {
          lines.push('if "%store%"=="' + s + '" set "message=Ez da jokoaren karpeta aurkitu. Idatzi eskuz non dagoen."');
          lines.push('if "%store%"=="' + s + '" set "example=' + STORE_INFO[s].exampleBat + '"');
        });
        lines.push(
          'echo(!message!',
          'echo((adb. !example!)',
          'endlocal',
          ':set_path_manually_loop',
          'set "gamepath="',
          'set /p "gamepath=Kokalekua: "',
          'if not defined gamepath goto set_path_manually_retry',
          'set "gamepath=%gamepath:"=%"',
          'if exist "%gamepath%\\" exit /b 0',
          ':set_path_manually_retry',
          'echo Sartutako kokalekua ez da existitzen. Saiatu berriz.',
          'goto set_path_manually_loop'
        );
        return lines.join('\n');
      }

      function generateBatGetGamePathFunction() {
        var stores = checkedStores();
        var lines = [
          ':get_game_path',
          'set "gamepath=%~1"',
          'set "subdir="',
        ];
        stores.forEach(function (s) {
          lines.push('if "%store%"=="' + s + '" set "subdir=%' + s + 'subdir%"');
        });
        stores.forEach(function (s) {
          lines.push('if not defined gamepath if "%store%"=="' + s + '" call :get_' + s + '_path');
        });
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

      function generateBatDecompressAssetsFunction() {
        return [
          ':decompress_assets',
          'echo.',
          'echo Baliabideak deskonprimatzen...',
          '',
          '".\\%itzultool_filename%" decompress "%gamepath%\\data.unity3d" || exit /b 1',
          'exit /b 0',
        ].join('\n');
      }

      function generateBatExtractAssetsFunction() {
        return [
          ':extract_assets',
          'echo.',
          'echo Baliabideak ateratzen...',
          '',
          '".\\%itzultool_filename%" extractassets "%gamepath%\\' + unity3dFile() + '" resources.assets || exit /b 1',
          'exit /b 0',
        ].join('\n');
      }

      function generateBatChooseCompressFunction() {
        return [
          ':choose_whether_compress',
          'set "compress="',
          'if /i "%~1"=="true" set "compress=true"',
          'if /i "%~1"=="false" set "compress=false"',
          'if defined compress exit /b 0',
          '',
          ':choose_whether_compress_loop',
          batEcho('Amaieran bundlea konprimatu? Diskoan leku gutxiago hartuko du, baina konprimatzeko prozesua motela da (5min inguru).'),
          batEcho('    1: Bai'),
          batEcho('    2: Ez'),
          batEcho('    (idatzi 1 edo 2 eta sakatu SARTU tekla)'),
          'set "c="',
          'set /p "c="',
          'if "%c%"=="1" set "compress=true"',
          'if "%c%"=="2" set "compress=false"',
          'if defined compress exit /b 0',
          'echo.',
          batEcho('OKERREKO AUKERA. Idatzi 1 (BAI) edo 2 (EZ) eta sakatu SARTU tekla.'),
          'echo.',
          'goto choose_whether_compress_loop',
        ].join('\n');
      }

      function generateBatCompressAssetsFunction() {
        return [
          ':compress_assets',
          'if /i not "%compress%"=="true" (',
          '    move /y "%gamepath%\\data.unity3d.decomp" "%gamepath%\\data.unity3d" >nul || exit /b 1',
          '    exit /b 0',
          ')',
          'echo.',
          batEcho('Baliabideak konprimatzen. Honek luze jo dezake (5min inguru)...'),
          '',
          '".\\%itzultool_filename%" compress "%gamepath%\\data.unity3d.decomp" "%gamepath%\\data.unity3d" || exit /b 1',
          'del "%gamepath%\\data.unity3d.decomp" || exit /b 1',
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
        var filename = sanitizeGameName(getVal('joko-izena')) + '-eu' + (isWindows ? '.bat' : '.sh');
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
