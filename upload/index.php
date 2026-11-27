<!DOCTYPE html>
<html lang="ru">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>CipherNote</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:ital,opsz,wght@0,14..32,300;0,14..32,400;0,14..32,500;0,14..32,600;1,14..32,300&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="style.css?v=20260509-restored-perfect">
</head>
<body>
  <!-- Р¤РћРќ (РўСѓС‚ Р±РѕР»СЊС€Рµ РЅРµС‚ Р·Р°РґРІРѕРµРЅРЅРѕРіРѕ С‚РµРіР°!) -->
  <div class="cinema-bg" aria-hidden="true">
    <div class="cinema-gradient"></div>
    <div class="cinema-aurora"></div>
    <div class="cinema-beam"></div>
    <div class="cinema-orb orb-a"></div>
    <div class="cinema-orb orb-b"></div>
    <div class="cinema-orb orb-c"></div>
    <div class="cinema-grid"></div>
    <div class="cinema-noise"></div>
  </div>

  <div class="top-line"></div>

  <div id="auth-modal" class="auth-overlay is-hidden">
    <div class="auth-box">
      <button class="auth-close" type="button" onclick="closeAuthModal()" aria-label="Р—Р°РєСЂС‹С‚СЊ РѕРєРЅРѕ РІС…РѕРґР°">Г—</button>

      <div class="auth-head">
        <div class="logo-mark"></div>
        <span class="auth-brand">ciphernote</span>
      </div>

      <div class="auth-tabs">
        <button class="auth-tab active" id="tab-login" type="button" onclick="switchTab('login')">Р’РѕР№С‚Рё</button>
        <button class="auth-tab" id="tab-reg" type="button" onclick="switchTab('register')">Р РµРіРёСЃС‚СЂР°С†РёСЏ</button>
      </div>

      <form id="form-login" class="auth-form" onsubmit="submitLogin(); return false;">
        <div class="auth-field">
          <label class="auth-label" for="login-email">Email</label>
          <input class="auth-input" id="login-email" name="email" type="email" placeholder="you@example.com" autocomplete="email" required>
        </div>
        <div class="auth-field">
          <label class="auth-label" for="login-pass">РџР°СЂРѕР»СЊ</label>
          <input class="auth-input" id="login-pass" name="password" type="password" placeholder="вЂўвЂўвЂўвЂўвЂўвЂўвЂўвЂў" autocomplete="current-password" required>
        </div>
        <button class="auth-btn" id="btn-login-submit" type="submit">Р’РѕР№С‚Рё</button>
      </form>

      <form id="form-register" class="auth-form is-hidden" onsubmit="submitRegister(); return false;">
        <div class="auth-field">
          <label class="auth-label" for="reg-username">РРјСЏ РїРѕР»СЊР·РѕРІР°С‚РµР»СЏ</label>
          <input class="auth-input" id="reg-username" name="username" type="text" placeholder="username" autocomplete="username" required>
        </div>
        <div class="auth-field">
          <label class="auth-label" for="reg-email">Email</label>
          <input class="auth-input" id="reg-email" name="email" type="email" placeholder="you@example.com" autocomplete="email" required>
        </div>
        <div class="auth-field">
          <label class="auth-label" for="reg-pass">РџР°СЂРѕР»СЊ</label>
          <input class="auth-input" id="reg-pass" name="password" type="password" placeholder="РјРёРЅРёРјСѓРј 8 СЃРёРјРІРѕР»РѕРІ" autocomplete="new-password" required>
        </div>
        <button class="auth-btn" id="btn-reg-submit" type="submit">РЎРѕР·РґР°С‚СЊ Р°РєРєР°СѓРЅС‚</button>
      </form>

      <p class="auth-error" id="auth-error"></p>
    </div>
  </div>

  <nav>
    <div class="nav-inner">
      <a class="logo" href="#top">
        <div class="logo-mark"></div>
        <span>ciphernote</span>
      </a>

      <div class="nav-links">
        <a href="#app">РРЅСЃС‚СЂСѓРјРµРЅС‚</a>
        <a href="#notes-section">Р’Р°С€Рё Р·Р°РјРµС‚РєРё</a>
        <a href="#features">Рћ РїСЂРѕРµРєС‚Рµ</a>
      </div>

      <div class="nav-actions">
        <a href="advanced-notes.php" class="nav-new-feature" style="display: flex; align-items: center; gap: 6px;">
          <span class="badge-spark" style="display: flex; align-items: center;">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg>
          </span>
          <span>Р Р°СЃС€РёСЂРµРЅРЅС‹Рµ Р·Р°РјРµС‚РєРё</span>
        </a>

        <button class="nav-btn" type="button" onclick="document.getElementById('app').scrollIntoView({ behavior: 'smooth' })">
          <span class="btn-label">РџРѕРїСЂРѕР±РѕРІР°С‚СЊ</span>
        </button>

        <button id="auth-open-btn" class="btn-t btn-dec auth-open-btn" type="button" onclick="openAuthModal('login')">
          Р’РѕР№С‚Рё
        </button>

        <div id="user-bar" class="user-bar is-hidden">
          <span class="user-greeting">
            <span class="user-dot"></span>
            <span id="user-name">user</span>
          </span>
          <button class="btn-t btn-cl user-logout" type="button" onclick="doLogout()">Р’С‹Р№С‚Рё</button>
        </div>
      </div>
    </div>
  </nav>


  <div id="top" class="hero">
    <div class="hero-tag">
      <span class="tag-dash"></span>
      AES-256-GCM В· Р±СЂР°СѓР·РµСЂРЅРѕРµ С€РёС„СЂРѕРІР°РЅРёРµ
    </div>

    <h1>
      <span class="hw">РўРІРѕРё</span><span class="hw">&nbsp;Р·Р°РјРµС‚РєРё.</span><br>
      <span class="hw"><em>РўРѕР»СЊРєРѕ</em></span><span class="hw"><em>&nbsp;С‚РІРѕРё.</em></span>
    </h1>

    <p class="hero-desc">
      РЁРёС„СЂСѓР№ С‚РµРєСЃС‚ РїСЂСЏРјРѕ РІ Р±СЂР°СѓР·РµСЂРµ.<br>
      РЎРѕС…СЂР°РЅСЏР№ Р·Р°С€РёС„СЂРѕРІР°РЅРЅС‹Рµ Р·Р°РјРµС‚РєРё РІ Р»РёС‡РЅРѕРј СЃРїРёСЃРєРµ Рё РѕС‚РєСЂС‹РІР°Р№ РёС… РїРѕР·Р¶Рµ.
    </p>

    <div class="hero-actions">
      <button class="btn-hero" type="button" onclick="document.getElementById('app').scrollIntoView({ behavior: 'smooth' })">
        <span class="btn-label">РќР°С‡Р°С‚СЊ С€РёС„СЂРѕРІР°РЅРёРµ</span>
      </button>
      <span class="hero-hint">
        <span class="kbd">Ctrl</span>
        <span class="kbd">Enter</span>
        Р±С‹СЃС‚СЂРѕ Р·Р°С€РёС„СЂРѕРІР°С‚СЊ
      </span>
    </div>

    <div class="hero-stats">
      <div class="stat-item">
        <div class="stat-num" data-target="256" data-suffix="">0</div>
        <div class="stat-label">Р±РёС‚ РєР»СЋС‡</div>
      </div>
      <div class="stat-item">
        <div class="stat-num" data-target="100" data-suffix="k">0</div>
        <div class="stat-label">РёС‚РµСЂР°С†РёР№ PBKDF2</div>
      </div>
      <div class="stat-item">
        <div class="stat-num" data-target="1" data-suffix="">0</div>
        <div class="stat-label">Р°РєРєР°СѓРЅС‚ РґР»СЏ Р·Р°РјРµС‚РѕРє</div>
      </div>
    </div>
  </div>

  <div id="app" class="wrap reveal">
    <div class="sec-meta">
      <span class="sec-idx">01</span>
      <span class="sec-label">РРЅСЃС‚СЂСѓРјРµРЅС‚ С€РёС„СЂРѕРІР°РЅРёСЏ</span>
    </div>

    <div class="tool" id="tool">
      <div class="tool-mask" id="mask">
        <div class="mask-ring"></div>
        <span class="mask-txt" id="mask-txt">ENCRYPTING</span>
      </div>

      <div class="chrome">
        <div class="chrome-dots">
          <div class="ch-dot"></div>
          <div class="ch-dot"></div>
          <div class="ch-dot"></div>
        </div>
        <span class="chrome-name">ciphernote В· aes-256-gcm</span>
        <div class="chrome-right">
          <div class="status-dot" id="sdot"></div>
          <span class="chrome-status" id="cstat">idle</span>
        </div>
      </div>

      <div class="panels">
        <div class="panel">
          <div class="panel-head">
            <span class="panel-lbl">Р—Р°РјРµС‚РєР°</span>
            <span class="panel-chars" id="in-chars">0 СЃРёРјРІРѕР»РѕРІ</span>
          </div>
          <textarea id="note-in" placeholder="Р’РІРµРґРёС‚Рµ С‚РµРєСЃС‚ РґР»СЏ С€РёС„СЂРѕРІР°РЅРёСЏ..." oninput="countChars()" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false"></textarea>
        </div>

        <div class="panel">
          <div class="panel-head">
            <span class="panel-lbl">Р РµР·СѓР»СЊС‚Р°С‚</span>
            <span class="panel-chars" id="out-chars">вЂ”</span>
          </div>
          <textarea class="panel-out" id="note-out" placeholder="Р—Р°С€РёС„СЂРѕРІР°РЅРЅС‹Р№ С‚РµРєСЃС‚ РїРѕСЏРІРёС‚СЃСЏ Р·РґРµСЃСЊ..." readonly autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false"></textarea>
        </div>
      </div>

      <div class="tool-foot">
        <div class="pass-wrap title-field-wrap">
          <span class="pass-pre">Р·Р°РјРµС‚РєР°</span>
          <input class="title-input" id="note-title-input" type="text" placeholder="РЅР°Р·РІР°РЅРёРµ (РЅРµРѕР±СЏР·Р°С‚РµР»СЊРЅРѕ)" maxlength="255" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false">
        </div>

        <div class="pass-wrap">
          <span class="pass-pre">РєР»СЋС‡</span>
          <input type="password" id="pass" placeholder="РІРІРµРґРёС‚Рµ РїР°СЂРѕР»СЊ..." oninput="updateStrength(this.value)" autocomplete="new-password" autocorrect="off" autocapitalize="off" spellcheck="false">
          <button class="pass-eye" id="eye-btn" type="button" onclick="toggleEye()" title="РїРѕРєР°Р·Р°С‚СЊ РёР»Рё СЃРєСЂС‹С‚СЊ РїР°СЂРѕР»СЊ">
            <svg id="eye-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
              <circle cx="12" cy="12" r="3"></circle>
            </svg>
          </button>
        </div>

        <div class="pass-wrap algo-wrap">
          <span class="pass-pre">Р°Р»РіРѕСЂРёС‚Рј</span>
          <input id="cipher-algo" type="hidden" value="aes-gcm">
          <button id="cipher-algo-btn" class="algo-select-btn" type="button" aria-haspopup="listbox" aria-expanded="false">
            AES-256-GCM (СЂРµРєРѕРјРµРЅРґСѓРµС‚СЃСЏ)
          </button>
          <div id="cipher-algo-menu" class="algo-menu" role="listbox">
            <button class="algo-opt active" type="button" data-value="aes-gcm">AES-256-GCM (СЂРµРєРѕРјРµРЅРґСѓРµС‚СЃСЏ)</button>
            <button class="algo-opt" type="button" data-value="aes-cbc">AES-256-CBC</button>
            <button class="algo-opt" type="button" data-value="aes-ctr">AES-256-CTR</button>
            <button class="algo-opt" type="button" data-value="aes-gcm-128">AES-128-GCM</button>
            <button class="algo-opt" type="button" data-value="aes-cbc-128">AES-128-CBC</button>
            <button class="algo-opt" type="button" data-value="chacha20">ChaCha20-Poly1305</button>
            <button class="algo-opt" type="button" data-value="xchacha20">XChaCha20-Poly1305</button>
          </div>
        </div>

        <div class="strength-row" aria-hidden="true">
          <div class="sdot" id="s0"></div>
          <div class="sdot" id="s1"></div>
          <div class="sdot" id="s2"></div>
          <div class="sdot" id="s3"></div>
        </div>

        <div class="tool-acts">
          <button class="btn-t btn-enc" id="benc" type="button" onclick="doEncrypt()">ENCRYPT</button>
          <button class="btn-t btn-dec" type="button" onclick="doDecrypt()">DECRYPT</button>
          <button class="btn-t btn-save" type="button" onclick="doSave()">SAVE</button>
          <button class="btn-t btn-dec" type="button" onclick="doSave(true)">SAVE NEW</button>
          <button class="btn-t btn-cp" id="bcp" type="button" onclick="doCopy()">COPY</button>
          <button class="btn-t btn-cl" type="button" onclick="doClear()">CLEAR</button>
        </div>
      </div>
    </div>
  </div>

  <div id="notes-section" class="wrap reveal">
    <div class="sec-meta">
      <span class="sec-idx">02</span>
      <span class="sec-label">Р’Р°С€Рё Р·Р°РјРµС‚РєРё С‚СѓС‚</span>
    </div>
    <div class="notes-toolbar">
      <p class="notes-desc">РЎРѕС…СЂР°РЅСЏР№ Р·Р°С€РёС„СЂРѕРІР°РЅРЅС‹Рµ Р·Р°РјРµС‚РєРё РІ Р°РєРєР°СѓРЅС‚Рµ. РћРЅРё РѕСЃС‚Р°СЋС‚СЃСЏ РІ СЃРїРёСЃРєРµ, РїРѕРєР° С‚С‹ СЃР°Рј РёС… РЅРµ СѓРґР°Р»РёС€СЊ.</p>
      <button class="btn-t btn-dec notes-refresh" type="button" onclick="loadNotes()">РћР±РЅРѕРІРёС‚СЊ</button>
    </div>
    <div class="notes-list" id="notes-list"></div>
    <p class="notes-empty" id="notes-empty">РџРѕРєР° Р·Р°РјРµС‚РѕРє РЅРµС‚. Р—Р°С€РёС„СЂСѓР№ С‚РµРєСЃС‚ Рё РЅР°Р¶РјРё SAVE.</p>
  </div>

  <div id="features" class="wrap reveal">
    <div class="sec-meta">
      <span class="sec-idx">03</span>
      <span class="sec-label">РџРѕС‡РµРјСѓ СЌС‚Рѕ СЂР°Р±РѕС‚Р°РµС‚</span>
    </div>
    <div class="feat-grid">
      <div class="feat-item">
        <div class="feat-n">F вЂ” 01</div>
        <h3>РЁРёС„СЂРѕРІР°РЅРёРµ РІ Р±СЂР°СѓР·РµСЂРµ</h3>
        <p>РўРµРєСЃС‚ С€РёС„СЂСѓРµС‚СЃСЏ РЅР° С‚РІРѕС‘Рј СѓСЃС‚СЂРѕР№СЃС‚РІРµ С‡РµСЂРµР· Web Crypto API РґРѕ РѕС‚РїСЂР°РІРєРё РЅР° СЃРµСЂРІРµСЂ.</p>
      </div>
      <div class="feat-item">
        <div class="feat-n">F вЂ” 02</div>
        <h3>AES-256-GCM</h3>
        <p>Р”Р»СЏ РєР°Р¶РґРѕР№ РѕРїРµСЂР°С†РёРё СЃРѕР·РґР°СЋС‚СЃСЏ СЃР»СѓС‡Р°Р№РЅС‹Рµ СЃРѕР»СЊ Рё IV, РїРѕСЌС‚РѕРјСѓ РѕРґРёРЅР°РєРѕРІС‹Рµ С‚РµРєСЃС‚С‹ РЅРµ РґР°СЋС‚ РѕРґРёРЅР°РєРѕРІС‹Р№ СЂРµР·СѓР»СЊС‚Р°С‚.</p>
      </div>
      <div class="feat-item">
        <div class="feat-n">F вЂ” 03</div>
        <h3>Р›РёС‡РЅС‹Р№ СЃРїРёСЃРѕРє Р·Р°РјРµС‚РѕРє</h3>
        <p>РЎРµСЂРІРµСЂ С…СЂР°РЅРёС‚ С‚РѕР»СЊРєРѕ С€РёС„СЂС‚РµРєСЃС‚. Р Р°СЃС€РёС„СЂРѕРІРєР° РІРѕР·РјРѕР¶РЅР° С‚РѕР»СЊРєРѕ СЃ С‚РІРѕРёРј РїР°СЂРѕР»РµРј.</p>
      </div>
    </div>
  </div>

  <div class="wrap">
    <div class="sec-meta">
      <span class="sec-idx">04</span>
      <span class="sec-label">РљР°Рє СЌС‚Рѕ СЂР°Р±РѕС‚Р°РµС‚</span>
    </div>
    <div class="steps">
      <div class="step">
        <div class="step-n">01</div>
        <h4>Р’РІРµРґРё С‚РµРєСЃС‚</h4>
        <p>Р›СЋР±Р°СЏ Р·Р°РјРµС‚РєР°, РёРґРµСЏ РёР»Рё РїР°СЂРѕР»СЊ. Р’СЃС‘ РЅР°С‡РёРЅР°РµС‚СЃСЏ РІ Р»РµРІРѕР№ РїР°РЅРµР»Рё.</p>
      </div>
      <div class="step">
        <div class="step-n">02</div>
        <h4>Р—Р°РґР°Р№ РєР»СЋС‡</h4>
        <p>РџР°СЂРѕР»СЊ РёСЃРїРѕР»СЊР·СѓРµС‚СЃСЏ РґР»СЏ РІС‹РІРѕРґР° РєР»СЋС‡Р° С€РёС„СЂРѕРІР°РЅРёСЏ С‡РµСЂРµР· PBKDF2.</p>
      </div>
      <div class="step">
        <div class="step-n">03</div>
        <h4>РЎРѕС…СЂР°РЅРё СЂРµР·СѓР»СЊС‚Р°С‚</h4>
        <p>Р’ Р±Р°Р·Рµ РѕСЃС‚Р°С‘С‚СЃСЏ С‚РѕР»СЊРєРѕ Р·Р°С€РёС„СЂРѕРІР°РЅРЅС‹Р№ С‚РµРєСЃС‚ Рё РЅР°Р·РІР°РЅРёРµ Р·Р°РјРµС‚РєРё.</p>
      </div>
      <div class="step">
        <div class="step-n">04</div>
        <h4>РћС‚РєСЂРѕР№ РїРѕР·Р¶Рµ</h4>
        <p>Р’С‹Р±РµСЂРё Р·Р°РјРµС‚РєСѓ РёР· СЃРїРёСЃРєР°, РІСЃС‚Р°РІСЊ РєР»СЋС‡ Рё СЂР°СЃС€РёС„СЂСѓР№ РµС‘ РѕР±СЂР°С‚РЅРѕ РІ С‡РёС‚Р°РµРјС‹Р№ С‚РµРєСЃС‚.</p>
      </div>
    </div>
  </div>

  <div class="wrap reveal">
    <div class="cta-wrap">
      <div>
        <h2>Р“РѕС‚РѕРІ СЃРѕС…СЂР°РЅРёС‚СЊ<br><em>РїРµСЂРІСѓСЋ Р·Р°РјРµС‚РєСѓ?</em></h2>
        <p>Р’РѕР№С‚Рё РЅСѓР¶РЅРѕ С‚РѕР»СЊРєРѕ РґР»СЏ С…СЂР°РЅРµРЅРёСЏ Р·Р°РјРµС‚РѕРє. РЎР°РјРѕ С€РёС„СЂРѕРІР°РЅРёРµ СЂР°Р±РѕС‚Р°РµС‚ РїСЂСЏРјРѕ РІ Р±СЂР°СѓР·РµСЂРµ.</p>
      </div>
      <button class="btn-hero" type="button" onclick="document.getElementById('app').scrollIntoView({ behavior: 'smooth' })">
        <span class="btn-label">РћС‚РєСЂС‹С‚СЊ РёРЅСЃС‚СЂСѓРјРµРЅС‚</span>
      </button>
    </div>
  </div>

  <footer>
    <span class="foot-l">ciphernote</span>
    <div class="foot-links">
      <a href="#features">РљРѕРЅС„РёРґРµРЅС†РёР°Р»СЊРЅРѕСЃС‚СЊ</a>
      <a href="#notes-section">Р—Р°РјРµС‚РєРё</a>
      <a href="https://github.com/dannhiiick" target="_blank" rel="noreferrer">GitHub</a>
    </div>
    <span class="foot-r">В© 2026</span>
  </footer>

  <div class="toast" id="toast">
    <span class="toast-dot"></span>
    <span id="toast-msg"></span>
  </div>

  <script src="script.js?v=20260509-02"></script>
</body>
</html>