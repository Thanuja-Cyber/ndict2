/* ND ICT HUB - Main Application Controller (ES5 for Android 5.0.2+ Compatibility) */
(function () {
  var STORAGE_USER = "nd_ict_hub_username";
  var STORAGE_LANG = "nd_ict_hub_lang";

  var LAB_META = {
    python: { badge: "PY", file: "main.py", mode: "console" },
    html: { badge: "</>", file: "index.html", mode: "preview" },
    css: { badge: "{ }", file: "style.css", mode: "preview" },
    php: { badge: "PHP", file: "index.php", mode: "console" },
    pascal: { badge: "PAS", file: "program.pas", mode: "console" },
    sql: { badge: "SQL", file: "database.sql", mode: "console" }
  };

  var state = {
    lang: "en",
    username: "",
    activeView: "home",
    activeLab: "python",
    cssSubTab: "css",
    buffers: {
      python: "",
      html: "",
      css: "",
      cssHtml: "",
      php: "",
      pascal: "",
      sql: ""
    },
    sampleIndex: {
      python: 0,
      html: 0,
      css: 0,
      php: 0,
      pascal: 0,
      sql: 0
    },
    pendingInputs: [],
    inputCallback: null
  };

  function byId(id) {
    return document.getElementById(id);
  }

  function storageGet(key) {
    try {
      var val = localStorage.getItem(key);
      if (val) { return val; }
    } catch (e) {}
    try {
      if (window.AndroidBridge && window.AndroidBridge.getPref) {
        return window.AndroidBridge.getPref(key) || "";
      }
    } catch (e2) {}
    return "";
  }

  function storageSet(key, val) {
    try { localStorage.setItem(key, val); } catch (e) {}
    try {
      if (window.AndroidBridge && window.AndroidBridge.savePref) {
        window.AndroidBridge.savePref(key, val);
      }
    } catch (e2) {}
  }

  function haptic() {
    try {
      if (window.AndroidBridge && window.AndroidBridge.hapticTap) {
        window.AndroidBridge.hapticTap();
      }
    } catch (e) {}
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function t(key) {
    var dict = window.ND_I18N[state.lang] || window.ND_I18N.en;
    return dict[key] !== undefined ? dict[key] : key;
  }

  function initDefaultBuffers() {
    var samples = window.ND_LAB_SAMPLES;
    state.buffers.python = samples.python[0].code;
    state.buffers.html = samples.html[0].code;
    state.buffers.css = samples.css[0].css;
    state.buffers.cssHtml = samples.css[0].html;
    state.buffers.php = samples.php[0].code;
    state.buffers.pascal = samples.pascal[0].code;
    state.buffers.sql = samples.sql[0].code;
  }

  function applyLanguage() {
    var dict = window.ND_I18N[state.lang] || window.ND_I18N.en;
    var els = document.querySelectorAll("[data-i18n]");
    for (var i = 0; i < els.length; i++) {
      var k = els[i].getAttribute("data-i18n");
      if (dict[k] !== undefined) {
        els[i].textContent = dict[k];
      }
    }

    var nameInput = byId("username-input");
    if (nameInput) { nameInput.placeholder = dict.usernamePlaceholder; }

    var toggles = [byId("onboard-lang-toggle"), byId("main-lang-toggle")];
    for (var j = 0; j < toggles.length; j++) {
      var tg = toggles[j];
      if (!tg) { continue; }
      tg.setAttribute("data-lang", state.lang);
      var opts = tg.querySelectorAll(".lang-option");
      for (var o = 0; o < opts.length; o++) {
        if (opts[o].getAttribute("data-val") === state.lang) {
          opts[o].classList.add("active");
        } else {
          opts[o].classList.remove("active");
        }
      }
    }

    var labKeys = ["python", "html", "css", "php", "pascal", "sql"];
    for (var l = 0; l < labKeys.length; l++) {
      var lk = labKeys[l];
      var info = dict.labs[lk];
      byId("card-title-" + lk).textContent = info.title;
      byId("card-tag-" + lk).textContent = info.tag;
      byId("card-desc-" + lk).textContent = info.desc;
    }

    updateGreeting();
    if (state.activeView === "lab") {
      updateLabHeaderLabels();
    }
  }

  function toggleLanguage() {
    haptic();
    state.lang = state.lang === "en" ? "si" : "en";
    storageSet(STORAGE_LANG, state.lang);
    applyLanguage();
  }

  function getTimeSlot(hour) {
    if (hour >= 5 && hour < 12) { return "morning"; }
    if (hour >= 12 && hour < 17) { return "afternoon"; }
    if (hour >= 17 && hour < 20) { return "evening"; }
    return "night";
  }

  function formatClock(now) {
    var h = now.getHours();
    var m = now.getMinutes();
    var ampm = h >= 12 ? "PM" : "AM";
    var h12 = h % 12;
    if (h12 === 0) { h12 = 12; }
    return h12 + ":" + (m < 10 ? "0" + m : m) + " " + ampm;
  }

  function getQueryParam(key) {
    var search = window.location.search || "";
    if (!search) { return ""; }
    var pairs = search.slice(1).split("&");
    for (var i = 0; i < pairs.length; i++) {
      var kv = pairs[i].split("=");
      if (decodeURIComponent(kv[0]) === key) {
        return decodeURIComponent(kv[1] || "");
      }
    }
    return "";
  }

  function updateGreeting(forcedHour) {
    var now = new Date();
    var hour = (typeof forcedHour === "number" && !isNaN(forcedHour)) ? forcedHour : now.getHours();
    var slot = getTimeSlot(hour);
    var hero = byId("greeting-hero");
    if (!hero) { return; }

    hero.className = "greeting-hero glass-card theme-" + slot;

    var greetKey = "greeting" + slot.charAt(0).toUpperCase() + slot.slice(1);
    var labelKey = "timeLabel" + slot.charAt(0).toUpperCase() + slot.slice(1);
    var subKey = "greetingSub" + slot.charAt(0).toUpperCase() + slot.slice(1);

    byId("greeting-session-label").textContent = t(labelKey);
    byId("live-clock-text").textContent = formatClock(now);
    byId("greeting-sub-text").textContent = t(subKey);

    var uname = state.username || "Learner";
    byId("greeting-main-text").innerHTML =
      escapeHtml(t(greetKey)) + ', <span class="greeting-username">' + escapeHtml(uname) + "</span>!";

    byId("greeting-visual").innerHTML = window.ND_SKY_SVGS[slot] || "";
    byId("header-user-name").textContent = uname;
  }

  function showScreen(screenId, instant) {
    var screens = ["welcome-screen", "onboarding-screen", "main-app"];
    for (var i = 0; i < screens.length; i++) {
      var el = byId(screens[i]);
      if (screens[i] === screenId) {
        el.classList.remove("hidden");
        if (instant) {
          el.classList.add("active");
        } else {
          (function (target) {
            setTimeout(function () { target.classList.add("active"); }, 20);
          })(el);
        }
      } else {
        el.classList.remove("active");
        if (instant) {
          el.classList.add("hidden");
        }
      }
    }
  }

  function switchView(targetView, instant) {
    haptic();
    var homePane = byId("view-home");
    var labPane = byId("view-lab");

    if (targetView === "home") {
      state.activeView = "home";
      labPane.classList.remove("active");
      if (instant) { labPane.classList.add("hidden"); homePane.classList.remove("hidden"); }
      homePane.classList.add("active");
      updateGreeting();
    } else {
      var wasInLab = state.activeView === "lab" && state.activeLab !== targetView;
      state.activeView = "lab";
      state.activeLab = targetView;
      homePane.classList.remove("active");
      if (instant) { homePane.classList.add("hidden"); labPane.classList.remove("hidden"); }
      labPane.classList.add("active");
      loadLabWorkspace(targetView);
    }

    var dockItems = document.querySelectorAll(".dock-item");
    for (var i = 0; i < dockItems.length; i++) {
      if (dockItems[i].getAttribute("data-nav") === targetView) {
        dockItems[i].classList.add("active");
      } else {
        dockItems[i].classList.remove("active");
      }
    }
  }

  function saveCurrentEditorBuffer() {
    var editor = byId("code-editor");
    if (!editor) { return; }
    if (state.activeLab === "css") {
      if (state.cssSubTab === "css") { state.buffers.css = editor.value; }
      else { state.buffers.cssHtml = editor.value; }
    } else {
      state.buffers[state.activeLab] = editor.value;
    }
  }

  function updateLabHeaderLabels() {
    var lab = state.activeLab;
    var dict = window.ND_I18N[state.lang] || window.ND_I18N.en;
    var meta = LAB_META[lab];
    byId("lab-workspace-badge").textContent = meta.badge;
    byId("lab-workspace-name").textContent = dict.labs[lab].title;

    var fileLabel = lab === "css"
      ? (state.cssSubTab === "css" ? "style.css" : "index.html")
      : meta.file;
    byId("file-label-pill").textContent = fileLabel;
    byId("editor-filename").textContent = fileLabel;
    byId("output-title").textContent = meta.mode === "preview" ? t("outputTitlePreview") : t("outputTitleConsole");
  }

  function loadLabWorkspace(lab) {
    var meta = LAB_META[lab];
    var editor = byId("code-editor");
    var cssSubtabs = byId("css-subtabs");
    var filePill = byId("file-label-pill");

    if (lab === "css") {
      cssSubtabs.classList.remove("hidden");
      filePill.classList.add("hidden");
      editor.value = state.cssSubTab === "css" ? state.buffers.css : state.buffers.cssHtml;
    } else {
      cssSubtabs.classList.add("hidden");
      filePill.classList.remove("hidden");
      editor.value = state.buffers[lab];
    }

    renderSampleChips(lab);
    updateLabHeaderLabels();

    var consoleEl = byId("console-output");
    var iframeEl = byId("preview-iframe");
    if (meta.mode === "preview") {
      consoleEl.classList.add("hidden");
      iframeEl.classList.remove("hidden");
      executeCurrentLab();
    } else {
      iframeEl.classList.add("hidden");
      consoleEl.classList.remove("hidden");
      consoleEl.classList.remove("is-error");
      consoleEl.textContent = t("readyOutput");
      byId("output-meta").textContent = "Ready";
    }
  }

  function renderSampleChips(lab) {
    var bar = byId("samples-bar");
    var list = window.ND_LAB_SAMPLES[lab] || [];
    bar.innerHTML = "";
    for (var i = 0; i < list.length; i++) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "sample-chip" + (state.sampleIndex[lab] === i ? " active" : "");
      btn.textContent = list[i].label;
      (function (idx) {
        btn.addEventListener("click", function () {
          haptic();
          state.sampleIndex[lab] = idx;
          var item = list[idx];
          if (lab === "css") {
            state.buffers.css = item.css;
            state.buffers.cssHtml = item.html;
            byId("code-editor").value = state.cssSubTab === "css" ? item.css : item.html;
          } else {
            state.buffers[lab] = item.code;
            byId("code-editor").value = item.code;
          }
          renderSampleChips(lab);
          if (LAB_META[lab].mode === "preview") {
            executeCurrentLab();
          }
        });
      })(i);
      bar.appendChild(btn);
    }
  }

  function executeCurrentLab(collectedInputs) {
    saveCurrentEditorBuffer();
    var lab = state.activeLab;
    var consoleEl = byId("console-output");
    var iframeEl = byId("preview-iframe");
    var metaEl = byId("output-meta");
    var inputs = collectedInputs || [];

    if (lab === "html" || lab === "css") {
      var htmlDoc = lab === "html"
        ? state.buffers.html
        : ("<!DOCTYPE html><html><head><meta charset='UTF-8'><style>" + state.buffers.css + "</style></head><body>" + state.buffers.cssHtml + "</body></html>");
      try {
        var doc = iframeEl.contentDocument || (iframeEl.contentWindow && iframeEl.contentWindow.document);
        if (doc) {
          doc.open();
          doc.write(htmlDoc);
          doc.close();
        } else {
          iframeEl.srcdoc = htmlDoc;
        }
      } catch (e) {
        iframeEl.srcdoc = htmlDoc;
      }
      metaEl.textContent = t("renderedLive");
      return;
    }

    var startTime = Date.now();
    try {
      var result = "";
      if (lab === "python") {
        result = window.NDEngines.runPython(state.buffers.python, inputs);
      } else if (lab === "php") {
        result = window.NDEngines.runPHP(state.buffers.php);
      } else if (lab === "pascal") {
        result = window.NDEngines.runPascal(state.buffers.pascal, inputs);
      } else if (lab === "sql") {
        result = window.NDEngines.runSQL(state.buffers.sql);
      }
      var elapsed = Date.now() - startTime;
      consoleEl.classList.remove("is-error");
      consoleEl.textContent = result !== "" ? result : "(Program finished with no output)";
      metaEl.textContent = t("executedIn").replace("{ms}", String(elapsed));
    } catch (err) {
      if (err && err.__needInput) {
        openInputModal(err.prompt, inputs);
        return;
      }
      consoleEl.classList.add("is-error");
      consoleEl.textContent = window.NDEngines.formatError(err, "Execution Error");
      metaEl.textContent = "Error";
    }
  }

  function openInputModal(promptText, currentInputs) {
    var modal = byId("input-modal");
    var promptEl = byId("input-modal-prompt");
    var field = byId("input-modal-field");

    promptEl.textContent = promptText || "Enter value:";
    field.value = "";
    state.pendingInputs = currentInputs.slice();
    modal.classList.add("open");
    setTimeout(function () { field.focus(); }, 100);
  }

  function submitInputModal() {
    var modal = byId("input-modal");
    var field = byId("input-modal-field");
    var val = field.value;
    modal.classList.remove("open");
    state.pendingInputs.push(val);
    executeCurrentLab(state.pendingInputs);
  }

  function openEditNameModal() {
    haptic();
    var modal = byId("edit-name-modal");
    var field = byId("edit-name-field");
    var errEl = byId("edit-name-error");
    field.value = state.username;
    errEl.textContent = "";
    modal.classList.add("open");
    setTimeout(function () { field.focus(); }, 100);
  }

  function insertSymbol(sym) {
    haptic();
    var editor = byId("code-editor");
    var start = editor.selectionStart || 0;
    var end = editor.selectionEnd || 0;
    var val = editor.value;
    editor.value = val.slice(0, start) + sym + val.slice(end);
    editor.selectionStart = editor.selectionEnd = start + sym.length;
    editor.focus();
    saveCurrentEditorBuffer();
  }

  function bindEvents() {
    byId("onboard-lang-toggle").addEventListener("click", toggleLanguage);
    byId("main-lang-toggle").addEventListener("click", toggleLanguage);

    byId("username-form").addEventListener("submit", function (e) {
      e.preventDefault();
      var input = byId("username-input");
      var errEl = byId("username-error");
      var name = input.value.trim();
      if (!name) {
        haptic();
        errEl.textContent = t("usernameError");
        input.classList.remove("shake");
        void input.offsetWidth;
        input.classList.add("shake");
        input.focus();
        return;
      }
      haptic();
      errEl.textContent = "";
      state.username = name;
      storageSet(STORAGE_USER, name);
      updateGreeting();
      showScreen("main-app");
    });

    var labCards = document.querySelectorAll("[data-open-lab]");
    for (var i = 0; i < labCards.length; i++) {
      (function (card) {
        card.addEventListener("click", function () {
          switchView(card.getAttribute("data-open-lab"));
        });
      })(labCards[i]);
    }

    var dockItems = document.querySelectorAll(".dock-item");
    for (var d = 0; d < dockItems.length; d++) {
      (function (item) {
        item.addEventListener("click", function () {
          var target = item.getAttribute("data-nav");
          if (state.activeView === "lab") { saveCurrentEditorBuffer(); }
          switchView(target);
        });
      })(dockItems[d]);
    }

    byId("lab-back-btn").addEventListener("click", function () {
      saveCurrentEditorBuffer();
      switchView("home");
    });

    byId("lab-run-btn").addEventListener("click", function () {
      haptic();
      executeCurrentLab([]);
    });

    byId("lab-clear-btn").addEventListener("click", function () {
      haptic();
      byId("code-editor").value = "";
      saveCurrentEditorBuffer();
    });

    byId("lab-reset-btn").addEventListener("click", function () {
      haptic();
      var lab = state.activeLab;
      var idx = state.sampleIndex[lab] || 0;
      var item = window.ND_LAB_SAMPLES[lab][idx];
      if (lab === "css") {
        state.buffers.css = item.css;
        state.buffers.cssHtml = item.html;
        byId("code-editor").value = state.cssSubTab === "css" ? item.css : item.html;
      } else {
        state.buffers[lab] = item.code;
        byId("code-editor").value = item.code;
      }
      if (LAB_META[lab].mode === "preview") { executeCurrentLab([]); }
    });

    var cssTabs = document.querySelectorAll("[data-css-tab]");
    for (var c = 0; c < cssTabs.length; c++) {
      (function (btn) {
        btn.addEventListener("click", function () {
          haptic();
          saveCurrentEditorBuffer();
          state.cssSubTab = btn.getAttribute("data-css-tab");
          for (var k = 0; k < cssTabs.length; k++) {
            cssTabs[k].classList.toggle("active", cssTabs[k] === btn);
          }
          byId("code-editor").value = state.cssSubTab === "css" ? state.buffers.css : state.buffers.cssHtml;
          updateLabHeaderLabels();
        });
      })(cssTabs[c]);
    }

    byId("code-editor").addEventListener("input", function () {
      saveCurrentEditorBuffer();
    });

    var symBtns = document.querySelectorAll(".sym-btn");
    for (var s = 0; s < symBtns.length; s++) {
      (function (btn) {
        btn.addEventListener("click", function () {
          insertSymbol(btn.getAttribute("data-sym"));
        });
      })(symBtns[s]);
    }

    byId("input-modal-submit").addEventListener("click", submitInputModal);
    byId("input-modal-cancel").addEventListener("click", function () {
      byId("input-modal").classList.remove("open");
    });
    byId("input-modal-field").addEventListener("keydown", function (e) {
      if (e.keyCode === 13) { e.preventDefault(); submitInputModal(); }
    });

    byId("edit-user-btn").addEventListener("click", openEditNameModal);
    byId("edit-name-cancel").addEventListener("click", function () {
      byId("edit-name-modal").classList.remove("open");
    });
    byId("edit-name-save").addEventListener("click", function () {
      var field = byId("edit-name-field");
      var errEl = byId("edit-name-error");
      var val = field.value.trim();
      if (!val) {
        errEl.textContent = t("usernameError");
        return;
      }
      state.username = val;
      storageSet(STORAGE_USER, val);
      byId("edit-name-modal").classList.remove("open");
      updateGreeting();
    });

    window.__handleAndroidBack = function () {
      if (byId("input-modal").classList.contains("open")) {
        byId("input-modal").classList.remove("open");
        return true;
      }
      if (byId("edit-name-modal").classList.contains("open")) {
        byId("edit-name-modal").classList.remove("open");
        return true;
      }
      if (state.activeView === "lab") {
        saveCurrentEditorBuffer();
        switchView("home");
        return true;
      }
      return false;
    };
  }

  function startWelcomeSequence() {
    var fill = byId("welcome-loader-fill");
    setTimeout(function () { fill.style.width = "45%"; }, 120);
    setTimeout(function () { fill.style.width = "88%"; }, 650);
    setTimeout(function () { fill.style.width = "100%"; }, 1150);
    setTimeout(function () {
      if (state.username) {
        updateGreeting();
        showScreen("main-app");
      } else {
        showScreen("onboarding-screen");
        setTimeout(function () {
          var inp = byId("username-input");
          if (inp) { inp.focus(); }
        }, 320);
      }
    }, 1450);
  }

  function init() {
    var previewMode = getQueryParam("preview");
    state.lang = getQueryParam("lang") || storageGet(STORAGE_LANG) || "en";
    state.username = getQueryParam("name") || storageGet(STORAGE_USER) || "";
    initDefaultBuffers();
    applyLanguage();
    bindEvents();

    if (previewMode) {
      var forcedHour = getQueryParam("hour");
      var hNum = forcedHour !== "" ? parseInt(forcedHour, 10) : NaN;
      if (previewMode === "welcome") {
        byId("welcome-loader-fill").style.width = "72%";
        showScreen("welcome-screen", true);
      } else if (previewMode === "onboarding") {
        showScreen("onboarding-screen", true);
      } else {
        if (!state.username) { state.username = "Kasun"; }
        showScreen("main-app", true);
        updateGreeting(hNum);
        if (previewMode !== "home") {
          switchView(previewMode, true);
          if (getQueryParam("run") === "1") { executeCurrentLab([]); }
        }
      }
      return;
    }

    startWelcomeSequence();
    setInterval(updateGreeting, 30000);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
