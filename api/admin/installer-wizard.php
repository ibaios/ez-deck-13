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

          <!-- Itzultool (only Unity) -->
          <div class="conditional field" id="itzultool-block">
              <label>Itzultool erabili?</label>
              <div class="radio-group">
                <label class="radio-option">
                  <input type="radio" name="itzultool" value="bai">
                  Bai
                </label>
                <label class="radio-option">
                  <input type="radio" name="itzultool" value="ez">
                  Ez
                </label>
              </div>
          </div>

          <!-- Beste bat motor (conditional) -->
          <div class="conditional field" id="beste-itzulpen-block">
              <label for="itzulpen-url">Itzulpen fitxategiaren URLa</label>
              <input type="url" id="itzulpen-url" name="itzulpen_url" placeholder="https://...">
            </div>
            <div class="conditional field" style="margin-top: 14px;">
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

            <!-- data.unity3d konprimatuta (only if Q14 = bai) -->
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
              <label for="emip-url">EMIP fitxategiaren URLa</label>
              <input type="url" id="emip-url" name="emip_url" placeholder="https://...">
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
      const form = document.getElementById('wizard-form');

      // Helpers
      function show(id) {
        document.getElementById(id).classList.add('visible');
      }
      function hide(id) {
        document.getElementById(id).classList.remove('visible');
      }
      function radioVal(name) {
        const el = form.querySelector('input[name="' + name + '"]:checked');
        return el ? el.value : null;
      }

      // Q4 → Q5, Q6
      document.getElementById('denda-steam').addEventListener('change', updateDendak);
      document.getElementById('denda-gog').addEventListener('change', updateDendak);
      function updateDendak() {
        document.getElementById('denda-steam').checked ? show('steam-karpeta-block') : hide('steam-karpeta-block');
        document.getElementById('denda-gog').checked   ? show('gog-karpeta-block')   : hide('gog-karpeta-block');
      }

      // Q1 → Q8, Q11/Q12, Q13, Q14, Q15
      form.querySelectorAll('input[name="motor"]').forEach(function (el) {
        el.addEventListener('change', updateMotor);
      });
      function updateMotor() {
        var val = radioVal('motor');
        if (val === 'unity') {
          show('itzultool-block');
          hide('beste-itzulpen-block');
          show('unity3d-block');
          show('emip-block');
          show('unity-ekintzak-block');
        } else if (val === 'beste') {
          hide('itzultool-block');
          show('beste-itzulpen-block');
          hide('unity3d-block');
          hide('unity3d-konprimatu-block');
          hide('emip-block');
          hide('unity-ekintzak-block');
        } else {
          hide('itzultool-block');
          hide('beste-itzulpen-block');
          hide('unity3d-block');
          hide('unity3d-konprimatu-block');
          hide('emip-block');
          hide('unity-ekintzak-block');
        }
      }

      // Q14 → Q15
      form.querySelectorAll('input[name="unity3d"]').forEach(function (el) {
        el.addEventListener('change', function () {
          radioVal('unity3d') === 'bai' ? show('unity3d-konprimatu-block') : hide('unity3d-konprimatu-block');
        });
      });

      // Q9, Q10: ASCII art checkboxes
      document.getElementById('ascii-hasiera-check').addEventListener('change', function () {
        this.checked ? document.getElementById('ascii-hasiera-block').classList.add('visible')
                    : document.getElementById('ascii-hasiera-block').classList.remove('visible');
      });
      document.getElementById('ascii-amaiera-check').addEventListener('change', function () {
        this.checked ? document.getElementById('ascii-amaiera-block').classList.add('visible')
                    : document.getElementById('ascii-amaiera-block').classList.remove('visible');
      });
    })();
    </script>

  </body>
</html>
