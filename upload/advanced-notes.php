<!DOCTYPE html>
<html lang="ru">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Расширенные заметки - CipherNote</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:ital,opsz,wght@0,14..32,300;0,14..32,400;0,14..32,500;0,14..32,600;1,14..32,300&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="style.css?v=20260509-24">
</head>
<body>
  <!-- ФОН -->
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

  <nav>
    <div class="nav-inner">
      <a class="logo" href="/">
        <div class="logo-mark"></div>
        <span>ciphernote</span>
      </a>

      <div class="nav-links">
        <a href="/">Главная</a>
        <a href="/#features">О проекте</a>
        <span class="badge-new">Новое</span>
      </div>

      <div class="nav-actions">
        <button id="auth-open-btn" class="btn-t btn-dec auth-open-btn" type="button" onclick="openAuthModal('login')">
          Войти
        </button>

        <div id="user-bar" class="user-bar is-hidden">
          <span class="user-greeting">
            <span class="user-dot"></span>
            <span id="user-name">user</span>
          </span>
          <button class="btn-t btn-cl user-logout" type="button" onclick="doLogout()">Выйти</button>
        </div>
      </div>
    </div>
  </nav>

  <main>
    <section class="advanced-hero">
      <div class="advanced-hero-content">
        <div class="badge-feature">Новая функция</div>
        <h1>Расширенные заметки</h1>
        <p>Управляйте своими заметками с расширенными возможностями, свайпом и визуализацией связей</p>
      </div>
    </section>

    <section class="advanced-container">
      <div class="advanced-sidebar">
        <div class="advanced-header">
          <h2>Ваши заметки</h2>
          <button class="btn-new-note" type="button" onclick="createNewAdvancedNote()">+ Новая</button>
        </div>
        <div id="advanced-notes-list" class="notes-list">
          <div class="loading">Загрузка заметок...</div>
        </div>
      </div>

      <div class="advanced-main">
        <div id="advanced-editor" class="advanced-editor is-hidden">
          <div class="editor-header">
            <input id="note-title" class="note-title-input" type="text" placeholder="Заголовок заметки..." autocomplete="off">
            <div class="editor-actions">
              <button class="btn-icon" type="button" onclick="toggleHandTracking()" title="Управление жестами (Hand Tracking)">👆</button>
              <button class="btn-icon" type="button" onclick="saveAdvancedNote()" title="Сохранить">💾</button>
              <button class="btn-icon" type="button" onclick="deleteAdvancedNote()" title="Удалить">🗑️</button>
            </div>
          </div>
          <textarea id="note-content" class="note-content-input" placeholder="Начните писать..."></textarea>
        </div>

        <div id="advanced-empty" class="advanced-empty">
          <div class="empty-icon">📝</div>
          <p>Выберите или создайте новую заметку</p>
        </div>

        <div id="hand-tracking-overlay" class="hand-tracking-overlay is-hidden">
          <div class="hand-tracking-container">
            <div class="hand-tracking-header">
              <h3>Hand Tracking 👆</h3>
              <button class="btn-close-ht" type="button" onclick="toggleHandTracking()">×</button>
            </div>
            <video id="hand-video" class="hand-video"></video>
            <canvas id="hand-canvas" class="hand-canvas"></canvas>
            <div class="hand-info">
              <div class="hand-status" id="hand-status">Инициализация...</div>
              <div class="hand-gestures">
                <span>👌 Свайп влево/вправо для переключения</span>
                <span>✋ Поднятая ладонь = пауза</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="advanced-graph">
        <div class="graph-header">
          <h3>Граф связей</h3>
          <button class="btn-graph-toggle" type="button" onclick="toggleGraphView()">👁️</button>
        </div>
        <div id="graph-canvas" class="graph-canvas">
          <canvas id="network-canvas"></canvas>
        </div>
      </div>
    </section>
  </main>

  <script src="script.js?v=20260509-22"></script>
  <script async src="https://cdn.jsdelivr.net/npm/@mediapipe/camera_utils/camera_utils.js"></script>
  <script async src="https://cdn.jsdelivr.net/npm/@mediapipe/drawing_utils/drawing_utils.js"></script>
  <script async src="https://cdn.jsdelivr.net/npm/@mediapipe/hands/hands.js"></script>
  <script>
    // Инициализация расширенных заметок
    document.addEventListener('DOMContentLoaded', () => {
      checkSession();
      loadAdvancedNotes();
      initSwipeGestures();
      initGraphVisualization();
      initHandTracking();
    });
  </script>
</body>
</html>
