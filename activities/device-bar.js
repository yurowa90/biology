/*
  공용 기기 바 — 학교 태블릿·PC실처럼 여러 학생이 한 브라우저를 돌려 쓸 때를 위한 얇은 상단 바
  · 지금 기록의 이름, 자동 저장 시각, '내 기록 지우기'(이 활동 기록만, 화면 안에서 확인 후)
  · 이름 없이 보고서·결과 파일을 내보내려 하면 한 번 멈추고 이름을 먼저 적도록 안내(그래도 내보내기 가능)
  사용: <script src="device-bar.js" data-keys="저장키1,저장키2" defer></script>
  서버로 아무것도 보내지 않는다. 저장은 원래 앱이 하던 대로 이 브라우저(localStorage)에만 있다.
*/
(function () {
  "use strict";
  var me = document.currentScript;
  var KEYS = ((me && me.getAttribute("data-keys")) || "").split(",").map(function (s) { return s.trim(); }).filter(Boolean);
  if (!KEYS.length) return;
  var cleared = false, lastSaved = null;

  // 앱이 저장할 때 시각을 기록한다. 기록을 지운 뒤에는 같은 키로 다시 쓰지 않게 막는다(새로고침 직전 저장 방지)
  try {
    var orig = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) {
      if (this === window.localStorage && KEYS.indexOf(k) >= 0) {
        if (cleared) return;
        lastSaved = new Date(); setTimeout(paint, 0);
      }
      return orig.apply(this, arguments);
    };
  } catch (e) { /* 저장소를 못 쓰는 환경: 바는 안내만 */ }

  function read(k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } }
  function hasRecord() { return KEYS.some(function (k) { return !!read(k); }); }
  function findName(o, depth) {
    if (!o || typeof o !== "object" || depth > 2) return "";
    if (typeof o.name === "string" && o.name.trim()) return o.name.trim();
    for (var key in o) { if (o[key] && typeof o[key] === "object") { var n = findName(o[key], depth + 1); if (n) return n; } }
    return "";
  }
  function currentName() {
    for (var i = 0; i < KEYS.length; i++) { var raw = read(KEYS[i]); if (!raw) continue; try { var n = findName(JSON.parse(raw), 0); if (n) return n; } catch (e) {} }
    var home = read("sci_textbook_name"); return home ? home.trim() : "";
  }
  function hhmm(d) { return String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0"); }

  var css = ".dbar{--db-bg:#F3EFE6;--db-fg:#1F2A37;--db-mu:#5D6673;--db-ac:#1F7A63;--db-warn:#A83A25;--db-line:#E2D8C6;font:500 13.5px/1.4 'Pretendard Variable',Pretendard,'Apple SD Gothic Neo','Malgun Gothic',system-ui,sans-serif;background:var(--db-bg);color:var(--db-fg);border-bottom:1px solid var(--db-line);padding:6px max(14px,env(safe-area-inset-right,0px)) 6px max(14px,env(safe-area-inset-left,0px));display:flex;flex-wrap:wrap;gap:6px 14px;align-items:center;position:relative;z-index:50}" +
    "@media (prefers-color-scheme:dark){.dbar{--db-bg:#141A22;--db-fg:#E6EDF0;--db-mu:#9DADB7;--db-ac:#6FCB93;--db-warn:#F08A7E;--db-line:#2A3440}}" +
    ".dbar b{font-weight:700}.dbar .mu{color:var(--db-mu)}.dbar .warn{color:var(--db-warn);font-weight:700}.dbar .sp{flex:1 1 auto}" +
    ".dbar button{font:inherit;font-weight:700;min-height:32px;padding:4px 12px;border-radius:8px;border:1.5px solid var(--db-line);background:transparent;color:var(--db-fg);cursor:pointer}" +
    ".dbar button.pri{background:var(--db-warn);border-color:var(--db-warn);color:#fff}.dbar button:focus-visible{outline:3px solid var(--db-ac);outline-offset:2px}" +
    ".dbar .ask{display:flex;flex-wrap:wrap;gap:8px;align-items:center;width:100%;padding:4px 0}" +
    "@media print{.dbar{display:none}}";
  var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  var bar = document.createElement("div"); bar.className = "dbar"; bar.setAttribute("role", "region"); bar.setAttribute("aria-label", "이 기기의 내 기록");
  var info = document.createElement("span"), saved = document.createElement("span"), gap = document.createElement("span"), clr = document.createElement("button"), ask = document.createElement("div");
  saved.className = "mu"; saved.setAttribute("aria-live", "polite"); gap.className = "sp";
  clr.type = "button"; clr.textContent = "내 기록 지우기"; ask.className = "ask"; ask.hidden = true;
  bar.append(info, saved, gap, clr, ask);

  function paint() {
    var n = currentName();
    info.innerHTML = n ? "기록 주인: <b></b>" : '<span class="warn">이름이 비어 있어요</span> <span class="mu">· 보고서에 남도록 이 활동의 이름 칸에 적어 주세요</span>';
    if (n) info.querySelector("b").textContent = n;
    saved.textContent = lastSaved ? "· 자동 저장 " + hhmm(lastSaved) : (hasRecord() ? "· 이 기기에 저장된 기록을 불러왔어요" : "· 아직 저장된 기록이 없어요");
  }
  function confirmBox(msg, okText, onOk) {
    ask.innerHTML = ""; var m = document.createElement("span"); m.textContent = msg;
    var ok = document.createElement("button"); ok.type = "button"; ok.className = "pri"; ok.textContent = okText;
    var no = document.createElement("button"); no.type = "button"; no.textContent = "취소";
    ok.onclick = function () { ask.hidden = true; onOk(); }; no.onclick = function () { ask.hidden = true; clr.focus(); };
    ask.append(m, ok, no); ask.hidden = false; ok.focus();
  }
  clr.onclick = function () {
    confirmBox("이 기기에 저장된 이 활동의 기록을 지울까요? 지우면 되돌릴 수 없어요. 결과 파일을 먼저 내려받았는지 확인하세요.", "지우기", function () {
      cleared = true; KEYS.forEach(function (k) { try { window.localStorage.removeItem(k); } catch (e) {} });
      location.reload();
    });
  };

  // 이름 없이 내보내기를 누르면 한 번 멈춘다
  var EXPORT = /(내려받기|다운로드|결과 파일|보고서 (저장|내보내기|파일)|JSON|제출)/;
  var bypass = false;
  document.addEventListener("click", function (e) {
    if (bypass) return;
    var b = e.target.closest && e.target.closest("button, a"); if (!b || bar.contains(b)) return;
    if (!EXPORT.test(b.textContent || "")) return;
    if (currentName()) return;
    e.preventDefault(); e.stopPropagation(); window.scrollTo({ top: 0, behavior: "smooth" });
    confirmBox("이름이 비어 있어요. 이름 없이 내보내면 누구의 보고서인지 알 수 없어요. 이 활동의 이름 칸에 먼저 적어 주세요.", "그래도 내보내기", function () {
      bypass = true; try { b.click(); } finally { bypass = false; }
    });
  }, true);

  function mount() { document.body.insertBefore(bar, document.body.firstChild); paint(); }
  if (document.body) mount(); else document.addEventListener("DOMContentLoaded", mount);
  document.addEventListener("input", function () { setTimeout(paint, 50); });
})();
