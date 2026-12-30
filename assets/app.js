/* 알뜰닷컴 서울·수도권 선불폰 허브 — 검색·필터 + 30초 개통 판정기 */
(function () {
  "use strict";

  /* ============ 1) 지역 검색·필터 (index.html) ============ */
  var cards = Array.prototype.slice.call(document.querySelectorAll("[data-region-card]"));
  var searchInput = document.getElementById("region-search");
  var clearBtn = document.getElementById("search-clear");
  var countEl = document.getElementById("result-count");
  var hintEl = document.getElementById("search-hint");
  var emptyEl = document.getElementById("empty-state");
  var emptyQ = document.getElementById("empty-q");
  var provChips = Array.prototype.slice.call(document.querySelectorAll("[data-filter-province]"));
  var regionChips = Array.prototype.slice.call(document.querySelectorAll("[data-filter-region]"));
  var state = { province: "all", region: "all", q: "" };

  function normalize(s) {
    return (s || "").toLowerCase().replace(/\s+/g, "");
  }

  function applyFilter() {
    if (!cards.length) return;
    var tokens = state.q.trim().toLowerCase().split(/\s+/).filter(Boolean);
    var shown = 0;
    var aliasMatched = false;

    cards.forEach(function (card) {
      var okProv = state.province === "all" || card.getAttribute("data-province") === state.province;
      var okRegion = state.region === "all" || card.getAttribute("data-region") === state.region;
      var k = normalize(card.getAttribute("data-k"));
      var a = normalize(card.getAttribute("data-alias"));
      var okQ = true;
      if (tokens.length) {
        var direct = tokens.every(function (t) { return k.indexOf(normalize(t)) !== -1; });
        var viaAlias = !direct && tokens.every(function (t) { return (k + a).indexOf(normalize(t)) !== -1; });
        okQ = direct || viaAlias;
        if (viaAlias) aliasMatched = true;
      }
      var show = okProv && okRegion && okQ;
      card.classList.toggle("is-hidden", !show);
      if (show) shown += 1;
    });

    if (countEl) {
      if (state.q.trim()) {
        countEl.innerHTML = "‘" + escapeHtml(state.q.trim()) + "’ 검색 결과 <strong>" + shown + "</strong>개 권역";
      } else {
        countEl.innerHTML = "전체 " + cards.length + "개 권역 중 <strong>" + shown + "</strong>개 표시";
      }
    }
    if (hintEl) {
      if (tokens.length && aliasMatched && shown > 0) {
        hintEl.textContent = "직접 등록된 권역명이 아닌 인접 검색어도 함께 찾았어요. 모든 권역은 100% 사전예약 확정 후 정확한 방문 위치를 안내해요.";
      } else {
        hintEl.textContent = "";
      }
    }
    if (emptyEl) {
      var isEmpty = shown === 0;
      emptyEl.classList.toggle("is-on", isEmpty);
      if (isEmpty && emptyQ) emptyQ.textContent = state.q.trim() || "선택한 조건";
    }
    if (clearBtn) clearBtn.classList.toggle("is-on", !!state.q.trim());
  }

  function escapeHtml(s) {
    return s.replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  if (searchInput) {
    searchInput.addEventListener("input", function () {
      state.q = searchInput.value || "";
      applyFilter();
    });
    searchInput.addEventListener("search", function () {
      state.q = searchInput.value || "";
      applyFilter();
    });
  }
  if (clearBtn) {
    clearBtn.addEventListener("click", function () {
      if (searchInput) searchInput.value = "";
      state.q = "";
      applyFilter();
      if (searchInput) searchInput.focus();
    });
  }
  provChips.forEach(function (chip) {
    chip.addEventListener("click", function () {
      state.province = chip.getAttribute("data-filter-province") || "all";
      state.region = "all";
      provChips.forEach(function (c) { c.classList.toggle("is-active", c === chip); });
      regionChips.forEach(function (c) { c.classList.toggle("is-active", c.getAttribute("data-filter-region") === "all"); });
      applyFilter();
    });
  });
  regionChips.forEach(function (chip) {
    chip.addEventListener("click", function () {
      state.region = chip.getAttribute("data-filter-region") || "all";
      state.province = "all";
      regionChips.forEach(function (c) { c.classList.toggle("is-active", c === chip); });
      provChips.forEach(function (c) { c.classList.toggle("is-active", c.getAttribute("data-filter-province") === "all"); });
      applyFilter();
    });
  });
  if (cards.length) applyFilter();

  /* ============ 2) 30초 개통 판정기 (index.html) ============ */
  var checker = document.querySelector("[data-checker]");
  if (!checker) return;

  var answers = { state: null, id: null, sim: null };
  var stepEls = Array.prototype.slice.call(checker.querySelectorAll("[data-step]"));
  var stepLabel = checker.querySelector("[data-step-label]");
  var dots = Array.prototype.slice.call(checker.querySelectorAll(".step-dots i"));
  var resultEl = checker.querySelector("[data-result]");
  var currentStep = 1;

  var stepTitles = {
    1: "1 / 3 · 지금 통신 상황",
    2: "2 / 3 · 본인확인 수단",
    3: "3 / 3 · 가지고 있는 유심"
  };

  function showStep(n) {
    currentStep = n;
    stepEls.forEach(function (el) {
      el.hidden = Number(el.getAttribute("data-step")) !== n;
    });
    if (stepLabel) stepLabel.textContent = stepTitles[n];
    dots.forEach(function (d, i) { d.classList.toggle("on", i < n); });
    if (resultEl) resultEl.classList.remove("is-on");
  }

  function judge(s) {
    var lgOnly = s.state === "device";
    var r = { state: s.state, id: s.id, sim: s.sim, lgOnly: lgOnly };

    /* 가능 망 */
    if (lgOnly) {
      r.net = "LG U+망 (KT 단말기 미납금이 있으면 KT망은 제한돼요)";
    } else if (s.state === "overdue") {
      r.net = "KT망 · LG U+망 모두 가능 (단순 요금 연체만 있으면 KT망도 돼요)";
    } else if (s.state === "credit") {
      r.net = "KT망 · LG U+망 모두 가능 (통신 신용조회 없이 충전식)";
    } else if (s.state === "restrict") {
      r.net = "KT망 · LG U+망 모두 가능 (가입제한 전체 해제 후)";
    } else {
      r.net = "KT망 · LG U+망 모두 가능";
    }

    /* 유심 */
    var needUsim = lgOnly ? "LG U+ 모두의 원칩" : "KT 바로유심 또는 LG U+ 모두의 원칩";
    if (s.sim === "kt") {
      if (lgOnly) {
        r.usim = "KT 바로유심은 LG U+망에 쓸 수 없어요 → LG U+ 모두의 원칩으로 준비";
        r.usimWarn = true;
      } else {
        r.usim = "KT 바로유심 그대로 사용 가능 (KT망으로 개통)";
      }
    } else if (s.sim === "lg") {
      r.usim = "LG U+ 모두의 원칩 그대로 사용 가능 (LG U+망으로 개통)";
    } else {
      r.usim = "유심 없음 → 방문개통은 유심 준비 없이 가능 / 비대면은 " + needUsim + " 준비";
    }

    /* 개통 방법 */
    if (s.id === "none") {
      r.path = "방문개통(예약 후 방문) — 본인확인 수단이 준비되면 비대면 셀프개통도 가능해요";
    } else {
      r.path = "비대면 셀프개통 가능 — 앤플랫폼 홈페이지는 담당자 승인 없이 신청 완료 → 바로 첫 충전이면 끝!";
    }

    /* 결과 제목·태그 */
    if (s.id === "none") {
      r.tagClass = "result-tag--warn";
      r.tag = "신분증 준비 필요";
      r.title = "본인확인 수단만 준비되면 비대면으로 바로 개통돼요";
    } else if (lgOnly && s.sim === "kt") {
      r.tagClass = "result-tag--warn";
      r.tag = "유심 교체 필요";
      r.title = "LG U+망 · LG U+ 모두의 원칩으로 바꾸면 개통돼요";
    } else if (lgOnly) {
      r.tagClass = "result-tag--ok";
      r.tag = "지금 바로 개통 가능";
      r.title = "LG U+망 · LG U+ 모두의 원칩으로 개통 가능해요";
    } else if (s.sim === "kt") {
      r.tagClass = "result-tag--ok";
      r.tag = "지금 바로 개통 가능";
      r.title = "KT망 · KT 바로유심 그대로 개통 가능해요";
    } else if (s.sim === "lg") {
      r.tagClass = "result-tag--ok";
      r.tag = "지금 바로 개통 가능";
      r.title = "LG U+망 · LG U+ 모두의 원칩 그대로 개통 가능해요";
    } else {
      r.tagClass = "result-tag--ok";
      r.tag = "지금 바로 개통 가능";
      r.title = "KT망·LG U+망 모두 가능해요 — 유심만 맞추면 돼요";
    }

    /* 상황별 한 줄 안내 */
    var notes = [];
    if (s.state === "device") {
      notes.push("KT 단말기 미납금이 있으면 KT망은 제한돼요. LG U+망 유심(모두의 원칩)으로 개통해요.");
    } else if (s.state === "overdue") {
      notes.push("단순 통신 요금 연체만 있으면 KT망도 개통돼요. 본인 명의 새 번호 신규 개통으로 진행해요.");
    } else if (s.state === "credit") {
      notes.push("개인회생·신용불량이어도 통신 신용조회 없이 충전식 선불로 개통돼요.");
    } else if (s.state === "restrict") {
      notes.push("본인이 건 가입제한은 엠세이퍼·PASS·카카오뱅크 앱에서 09:00~22:00에 전체 해제한 뒤 개통하고, 개통이 끝나면 다시 잠가 두세요.");
    } else {
      notes.push("미납이 없으면 KT망·LG U+망 어느 쪽이든 유심만 맞추면 돼요.");
    }
    if (s.id === "mobile") {
      notes.push("행안부 모바일 신분증은 본인 명의 스마트폰과 국내 통신 본인확인이 있어야 발급돼요.");
    }
    if (s.id === "none") {
      notes.push("준비물은 실물 신분증 원본 또는 행안부 모바일 신분증 중 하나예요. 가족·위임장 포함 대리인 개통은 불가해요.");
    }
    if (lgOnly && s.sim === "kt") {
      notes.push("유심은 망 전용이라 KT 바로유심을 LG U+망에 쓸 수 없어요. LG U+ 모두의 원칩을 준비해 주세요.");
    }
    if (s.sim === "none" && s.id !== "none") {
      notes.push("비대면 셀프개통은 망에 맞는 유심을 준비한 뒤, 개통 완료 후 유심을 장착하고 전원을 껐다 켜요.");
    }
    r.note = notes.join(" ");

    r.selfLabel = "⚡ 바로 셀프개통하기";
    r.selfHref = "https://www.n-telecom.co.kr/kshi";
    if (s.id === "none") {
      r.selfLabel = "🧾 본인확인 준비물 보기";
      r.selfHref = "guides/verification/";
    }
    return r;
  }

  function render(r) {
    var tag = resultEl.querySelector("[data-r-tag]");
    var title = resultEl.querySelector("[data-r-title]");
    var net = resultEl.querySelector("[data-r-net]");
    var usim = resultEl.querySelector("[data-r-usim]");
    var path = resultEl.querySelector("[data-r-path]");
    var note = resultEl.querySelector("[data-r-note]");
    var kakao = resultEl.querySelector("[data-r-kakao]");
    var self = resultEl.querySelector("[data-r-self]");

    tag.className = "result-tag " + r.tagClass;
    tag.textContent = r.tag;
    title.textContent = r.title;
    net.textContent = r.net;
    usim.textContent = r.usim;
    path.textContent = r.path;
    note.textContent = r.note;
    if (kakao) kakao.textContent = "💬 이 조건으로 카톡 문의하기";
    if (self) {
      self.textContent = r.selfLabel;
      self.setAttribute("href", r.selfHref);
      if (r.selfHref.indexOf("http") === 0) {
        self.setAttribute("target", "_blank");
        self.setAttribute("rel", "noopener");
      } else {
        self.removeAttribute("target");
        self.removeAttribute("rel");
      }
    }
    resultEl.classList.add("is-on");
    resultEl.setAttribute("tabindex", "-1");
    try { resultEl.focus({ preventScroll: true }); } catch (e) {}
    var y = resultEl.getBoundingClientRect().top + window.pageYOffset - 90;
    window.scrollTo({ top: y, behavior: "smooth" });
  }

  checker.addEventListener("click", function (ev) {
    var opt = ev.target.closest ? ev.target.closest(".opt") : null;
    if (opt) {
      var q = opt.getAttribute("data-q");
      var v = opt.getAttribute("data-v");
      answers[q] = v;
      if (q === "state") showStep(2);
      else if (q === "id") showStep(3);
      else if (q === "sim") render(judge(answers));
      return;
    }
    var restart = ev.target.closest ? ev.target.closest("[data-restart]") : null;
    if (restart) {
      answers = { state: null, id: null, sim: null };
      showStep(1);
      var top = checker.getBoundingClientRect().top + window.pageYOffset - 70;
      window.scrollTo({ top: top, behavior: "smooth" });
    }
  });

  showStep(1);
})();
