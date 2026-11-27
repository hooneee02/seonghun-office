/* ===========================================================
   성훈님 비서실 — app logic (vanilla JS, localStorage only)
   =========================================================== */
(function () {
  'use strict';

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  var STORE_KEY = 'seonghunOffice.v1';

  /* ---------------- static data ---------------- */

  var ROOMS = {
    hall: {
      name: '대회의실', icon: '🪑', meta: 'ON 2명 · 지시·보고',
      desc: '두 비서가 한자리에 모여 오늘 할 일을 나누는 방이에요. @all 로 한 번에 지시하면 각자 담당으로 나눠 받아요.',
      members: ['pickle', 'sub'],
      task: '오늘 안건 3건 · 진행 2건'
    },
    boss: {
      name: '지휘실', icon: '👑', meta: 'ON 1명 · 총괄',
      desc: '총괄 비서 피클이 국시·학교 일정과 큰 결정을 정리하는 방이에요. 결정이 필요한 건 여기서 마무리해요.',
      members: ['pickle'],
      task: '국시 일정 점검 · 아침 브리핑 준비'
    },
    lounge: {
      name: '라운지', icon: '🛋️', meta: 'ON 1명 · 빠른 질문',
      desc: '부계정 비서가 리센느 일정·굿즈 소식과 빠른 질문을 받는 방이에요. 짧게 물어보기 좋아요.',
      members: ['sub'],
      task: '리센느 일정 정리 · 굿즈 체크'
    }
  };

  var PEOPLE = {
    user: { name: '성훈님', short: '성훈님 (대장님)', role: '대장님' },
    pickle: { name: '피클', short: '피클 (본계정)', role: '본계정 비서' },
    sub: { name: '부계정 비서', short: '부계정 비서', role: '' }
  };

  var PICKLE_SVG =
    '<svg viewBox="0 0 64 64" class="pickle" aria-hidden="true">' +
    '<path d="M32 9c10 0 17 8 17 20s-7 24-17 24S15 41 15 29 22 9 32 9z" fill="#93CD7E" stroke="#5C9A5E" stroke-width="2.4"/>' +
    '<ellipse cx="25" cy="24" rx="5" ry="8" fill="#B7E3A2" opacity=".75"/>' +
    '<circle cx="26" cy="31" r="2.8" fill="#2F4A33"/><circle cx="39" cy="31" r="2.8" fill="#2F4A33"/>' +
    '<circle cx="20" cy="37" r="3" fill="#F4A9A0" opacity=".6"/><circle cx="45" cy="37" r="3" fill="#F4A9A0" opacity=".6"/>' +
    '<path d="M28 39q4 3.4 8 0" fill="none" stroke="#2F4A33" stroke-width="2" stroke-linecap="round"/>' +
    '<path d="M27 47h10M29 45.5v-4M35 45.5v-4M27 45.5h10" fill="none" stroke="#FFFFFF" stroke-width="1.8" stroke-linecap="round" opacity=".8"/></svg>';

  var SUB_SVG =
    '<svg viewBox="0 0 64 64" class="pickle" aria-hidden="true">' +
    '<path d="M32 9c10 0 17 8 17 20s-7 24-17 24S15 41 15 29 22 9 32 9z" fill="#7FC48F" stroke="#4E8C64" stroke-width="2.4"/>' +
    '<ellipse cx="25" cy="24" rx="5" ry="8" fill="#AEE0B8" opacity=".75"/>' +
    '<circle cx="26" cy="31" r="2.8" fill="#2F4A33"/><circle cx="39" cy="31" r="2.8" fill="#2F4A33"/>' +
    '<circle cx="20" cy="37" r="3" fill="#F4A9A0" opacity=".6"/><circle cx="45" cy="37" r="3" fill="#F4A9A0" opacity=".6"/>' +
    '<path d="M28 39q4 3.4 8 0" fill="none" stroke="#2F4A33" stroke-width="2" stroke-linecap="round"/>' +
    '<path d="M27 47h10M29 45.5v-4M35 45.5v-4M27 45.5h10" fill="none" stroke="#FFFFFF" stroke-width="1.8" stroke-linecap="round" opacity=".8"/></svg>';

  var EVENTS = [
    { label: '간호사 국가고시', date: '2027-01-22', note: '국시 D-DAY' },
    { label: '리센느 멤버십 인증', date: '2026-12-08', note: '첫 단콘 선예매 준비' },
    { label: '리센느 첫 단콘 선예매', date: '2026-12-10', note: '티켓팅' },
    { label: '리센느 첫 단콘', date: '2027-02-19', note: '공연 2/19~21' }
  ];

  var TASK_STATUS = {
    todo: { label: '대기', next: 'doing' },
    doing: { label: '진행중', next: 'done' },
    done: { label: '완료', next: 'todo' }
  };

  /* ---------------- helpers ---------------- */

  function uid(prefix) {
    return (prefix || 'id') + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
  }

  function pad2(n) { return n < 10 ? '0' + n : '' + n; }

  function timeLabel(ts) {
    var d = new Date(ts);
    var h = d.getHours();
    var m = d.getMinutes();
    var ap = h < 12 ? '오전' : '오후';
    var hh = h % 12; if (hh === 0) { hh = 12; }
    return ap + ' ' + hh + ':' + pad2(m);
  }

  function dateKey(d) {
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }

  function dayWord(d) {
    return ['일', '월', '화', '수', '목', '금', '토'][d.getDay()];
  }

  function todayLabel() {
    var d = new Date();
    return (d.getMonth() + 1) + '월 ' + d.getDate() + '일 (' + dayWord(d) + ')';
  }

  function diffDays(dateStr) {
    var now = new Date();
    var today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    var parts = String(dateStr).split('-');
    var target = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    return Math.round((target - today) / 86400000);
  }

  function ddayLabel(dateStr) {
    var diff = diffDays(dateStr);
    if (diff === 0) { return 'D-DAY'; }
    if (diff > 0) { return 'D-' + diff; }
    return 'D+' + Math.abs(diff);
  }

  function shortDate(dateStr) {
    var parts = String(dateStr).split('-');
    return Number(parts[1]) + '/' + Number(parts[2]);
  }

  var toastTimer = null;
  function toast(msg) {
    var el = $('#toast');
    if (!el) { return; }
    el.textContent = msg;
    el.classList.add('is-on');
    if (toastTimer) { clearTimeout(toastTimer); }
    toastTimer = setTimeout(function () { el.classList.remove('is-on'); }, 2400);
  }

  /* ---------------- state ---------------- */

  function defaultState() {
    var now = Date.now();
    return {
      v: 1,
      prefs: { mode: 'clay', motion: true, tab: 'office', sender: 'user' },
      currentRoom: 'hall',
      messages: {
        hall: [
          { id: uid('seed'), type: 'system', text: '대회의실이에요. @all 로 두 비서에게 한 번에 지시할 수 있어요.' },
          { id: uid('seed'), who: 'pickle', text: '성훈 님, 대회의실 준비됐어요. 오늘 안건은 국시 계획, 리센느 선예매, 블로그 초안이에요.', ts: now - 5400000, sim: true },
          { id: uid('seed'), who: 'sub', text: '저는 굿즈·일정 쪽 확인해서 정리해 둘게요. 급한 건 라운지로 불러 주세요.', ts: now - 5280000, sim: true }
        ],
        boss: [
          { id: uid('seed'), type: 'system', text: '지휘실이에요. 결정이 필요한 일을 여기서 마무리해요.' },
          { id: uid('seed'), who: 'pickle', text: '성훈 님, 국시까지 ' + ddayLabel('2027-01-22') + '이에요. 오늘은 성인간호학 20문제로 잡아둘게요.', ts: now - 3600000, sim: true }
        ],
        lounge: [
          { id: uid('seed'), type: 'system', text: '라운지예요. 짧은 질문은 여기서 바로 물어보세요.' },
          { id: uid('seed'), who: 'sub', text: '리센느 선예매 조건이나 굿즈 재고, 바로 확인해 드릴게요.', ts: now - 2400000, sim: true }
        ]
      },
      tasks: [
        { id: uid('t'), title: '국시 D-Day 점검 · 성인간호학 문제집 20문제', assignee: 'pickle', status: 'doing', due: '2027-01-22', createdAt: now - 5000 },
        { id: uid('t'), title: '블로그 정보글 초안 발행', assignee: 'pickle', status: 'todo', due: '', createdAt: now - 4000 },
        { id: uid('t'), title: '배송 조회 · 도착 예정 정리', assignee: 'pickle', status: 'done', due: '', createdAt: now - 3000 },
        { id: uid('t'), title: '리센느 첫 단콘 선예매 일정 정리', assignee: 'sub', status: 'todo', due: '2026-12-10', createdAt: now - 2000 },
        { id: uid('t'), title: '멤버십 인증 날짜 알림 맞추기', assignee: 'sub', status: 'todo', due: '2026-12-08', createdAt: now - 1500 },
        { id: uid('t'), title: '공공기관 퀴즈 응모 목록 정리', assignee: 'sub', status: 'doing', due: '', createdAt: now - 1000 }
      ],
      limits: {
        pickle: { usage: 0, credits: 0 },
        sub: { usage: 0, credits: 0 }
      },
      memos: []
    };
  }

  var state = loadState();

  function loadState() {
    var base = defaultState();
    var raw = null;
    try { raw = window.localStorage.getItem(STORE_KEY); } catch (err) { raw = null; }
    if (!raw) { return base; }
    var saved;
    try { saved = JSON.parse(raw); } catch (err) { return base; }
    if (!saved || typeof saved !== 'object') { return base; }

    base.prefs.mode = saved.prefs && saved.prefs.mode === 'basic' ? 'basic' : 'clay';
    base.prefs.motion = !(saved.prefs && saved.prefs.motion === false);
    base.prefs.tab = saved.prefs && saved.prefs.tab ? saved.prefs.tab : 'office';
    base.prefs.sender = saved.prefs && PEOPLE[saved.prefs.sender] ? saved.prefs.sender : 'user';
    base.currentRoom = saved.currentRoom && ROOMS[saved.currentRoom] ? saved.currentRoom : 'hall';

    if (saved.messages && typeof saved.messages === 'object') {
      Object.keys(ROOMS).forEach(function (room) {
        var list = saved.messages[room];
        if (Array.isArray(list)) {
          base.messages[room] = list.filter(function (m) {
            return m && typeof m === 'object' && (m.type === 'system' || (typeof m.text === 'string' && PEOPLE[m.who]));
          }).slice(-120);
        }
      });
    }

    if (Array.isArray(saved.tasks)) {
      base.tasks = saved.tasks.filter(function (t) {
        return t && typeof t.title === 'string' && (t.assignee === 'pickle' || t.assignee === 'sub');
      }).map(function (t) {
        return {
          id: typeof t.id === 'string' ? t.id : uid('t'),
          title: t.title.slice(0, 120),
          assignee: t.assignee,
          status: TASK_STATUS[t.status] ? t.status : 'todo',
          due: typeof t.due === 'string' ? t.due : '',
          createdAt: Number(t.createdAt) || Date.now()
        };
      });
    }

    if (saved.limits) {
      ['pickle', 'sub'].forEach(function (acc) {
        var src = saved.limits[acc] || {};
        base.limits[acc] = {
          usage: clampNum(src.usage, 0, 100, 0),
          credits: clampNum(src.credits, 0, 300, 0)
        };
      });
    }

    if (Array.isArray(saved.memos)) {
      base.memos = saved.memos.filter(function (m) {
        return m && typeof m.text === 'string';
      }).map(function (m) {
        return {
          id: typeof m.id === 'string' ? m.id : uid('m'),
          text: m.text.slice(0, 200),
          done: !!m.done,
          pinned: !!m.pinned,
          createdAt: Number(m.createdAt) || Date.now()
        };
      });
    }
    return base;
  }

  function clampNum(value, min, max, fallback) {
    var n = Number(value);
    if (!isFinite(n)) { return fallback; }
    return Math.min(max, Math.max(min, Math.round(n)));
  }

  var saveWarned = false;
  function save() {
    try {
      window.localStorage.setItem(STORE_KEY, JSON.stringify(state));
    } catch (err) {
      if (!saveWarned) {
        saveWarned = true;
        toast('이 브라우저에는 저장할 수 없어요. 새로고침하면 기록이 사라져요.');
      }
    }
  }

  /* ---------------- tabs ---------------- */

  var TABS = ['office', 'meeting', 'work', 'team', 'limits', 'memo'];

  function setTab(name, opts) {
    if (TABS.indexOf(name) === -1) { name = 'office'; }
    TABS.forEach(function (key) {
      var btn = $('#tab-' + key);
      var view = $('#view-' + key);
      var on = key === name;
      if (btn) {
        btn.classList.toggle('is-active', on);
        btn.setAttribute('aria-selected', on ? 'true' : 'false');
        btn.tabIndex = on ? 0 : -1;
      }
      if (view) {
        view.classList.toggle('is-active', on);
        view.hidden = !on;
      }
    });
    state.prefs.tab = name;
    save();
    if (!opts || opts.scroll !== false) {
      var main = $('#main');
      if (main && window.scrollY > 220) {
        window.scrollTo({ top: Math.max(0, main.offsetTop - 12), behavior: 'smooth' });
      }
    }
  }

  $$('.tab').forEach(function (btn) {
    btn.addEventListener('click', function () { setTab(btn.getAttribute('data-view')); });
    btn.addEventListener('keydown', function (e) {
      var idx = TABS.indexOf(btn.getAttribute('data-view'));
      var next = null;
      if (e.key === 'ArrowRight') { next = (idx + 1) % TABS.length; }
      if (e.key === 'ArrowLeft') { next = (idx - 1 + TABS.length) % TABS.length; }
      if (next === null) { return; }
      e.preventDefault();
      var target = $('#tab-' + TABS[next]);
      setTab(TABS[next], { scroll: false });
      if (target) { target.focus(); }
    });
  });

  $$('[data-go]').forEach(function (btn) {
    btn.addEventListener('click', function () { setTab(btn.getAttribute('data-go')); });
  });

  /* ---------------- office map ---------------- */

  var stage = $('#map-stage');
  var mapImg = $('#map-img');
  var MAP_SRC = {
    clay: { src: 'assets/office-clay.jpg', alt: '성훈님 비서실 클레이 오피스 맵 — 지휘실, 대회의실, 라운지' },
    basic: { src: 'assets/office-basic.jpg', alt: '성훈님 비서실 기본 스타일 오피스 맵 — 지휘실, 대회의실, 라운지' }
  };

  function applyMode(mode) {
    var m = mode === 'basic' ? 'basic' : 'clay';
    state.prefs.mode = m;
    if (stage) { stage.setAttribute('data-mode', m); }
    if (mapImg) {
      if (mapImg.getAttribute('src') !== MAP_SRC[m].src) {
        mapImg.setAttribute('src', MAP_SRC[m].src);
      }
      mapImg.setAttribute('alt', MAP_SRC[m].alt);
    }
    $$('[data-x-clay]').forEach(function (el) {
      el.style.setProperty('--x', el.getAttribute('data-x-' + m) || '50');
      el.style.setProperty('--y', el.getAttribute('data-y-' + m) || '50');
    });
    $$('[data-mode]').forEach(function (btn) {
      if (btn.classList.contains('chip')) {
        var on = btn.getAttribute('data-mode') === m;
        btn.classList.toggle('is-on', on);
        btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      }
    });
  }

  $$('[data-mode]').forEach(function (btn) {
    if (!btn.classList.contains('chip')) { return; }
    btn.addEventListener('click', function () {
      applyMode(btn.getAttribute('data-mode'));
      save();
      toast(btn.getAttribute('data-mode') === 'clay' ? '클레이 스타일로 바꿨어요' : '기본 스타일로 바꿨어요');
    });
  });

  function applyMotion(on) {
    state.prefs.motion = !!on;
    document.body.classList.toggle('motion-on', !!on);
    document.body.classList.toggle('motion-off', !on);
    var btn = $('#motion-toggle');
    if (btn) {
      btn.classList.toggle('is-on', !!on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    }
    var label = $('#motion-label');
    if (label) { label.textContent = on ? '움직임 ON' : '움직임 OFF'; }
  }

  var motionBtn = $('#motion-toggle');
  if (motionBtn) {
    motionBtn.addEventListener('click', function () {
      applyMotion(!state.prefs.motion);
      save();
    });
  }

  var selectedRoom = null;
  var roomPanel = $('#room-panel');

  function memberChip(who) {
    var span = document.createElement('span');
    span.className = 'member';
    span.textContent = '🥒 ' + PEOPLE[who].name + (PEOPLE[who].role ? ' · ' + PEOPLE[who].role : '');
    return span;
  }

  function selectRoom(roomId) {
    var room = ROOMS[roomId];
    if (!room || !roomPanel) { return; }
    selectedRoom = roomId;
    $('#room-panel-ico').textContent = room.icon;
    $('#room-panel-title').textContent = room.name;
    $('#room-panel-meta').textContent = room.meta;
    $('#room-panel-desc').textContent = room.desc;
    $('#room-panel-task').textContent = '🕒 ' + room.task;
    var members = $('#room-panel-members');
    members.textContent = '';
    room.members.forEach(function (who) { members.appendChild(memberChip(who)); });
    roomPanel.hidden = false;
    $$('.room').forEach(function (btn) {
      btn.classList.toggle('is-active', btn.getAttribute('data-room') === roomId);
    });
    if (typeof roomPanel.scrollIntoView === 'function') {
      try { roomPanel.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch (err) { /* noop */ }
    }
  }

  $$('[data-room]').forEach(function (btn) {
    btn.addEventListener('click', function () { selectRoom(btn.getAttribute('data-room')); });
    btn.addEventListener('keydown', function (e) {
      if (btn.tagName === 'BUTTON' && (e.key === 'Enter' || e.key === ' ')) { return; }
    });
  });

  var panelClose = $('#room-panel-close');
  if (panelClose) {
    panelClose.addEventListener('click', function () {
      roomPanel.hidden = true;
      selectedRoom = null;
      $$('.room').forEach(function (btn) { btn.classList.remove('is-active'); });
    });
  }

  var panelGo = $('#room-panel-go');
  if (panelGo) {
    panelGo.addEventListener('click', function () {
      if (!selectedRoom) { return; }
      switchRoom(selectedRoom);
      setTab('meeting');
    });
  }

  /* ---------------- chat ---------------- */

  var chatLog = $('#chat-log');
  var composer = $('#composer');
  var msgInput = $('#msg-input');
  var typingEl = null;
  var replyTimers = [];

  function avatarNode(who) {
    var span = document.createElement('span');
    span.className = 'msg-avatar' + (who === 'user' ? ' av-user' : '');
    if (who === 'pickle') { span.innerHTML = PICKLE_SVG; }
    else if (who === 'sub') { span.innerHTML = SUB_SVG; }
    else { span.textContent = '성'; }
    return span;
  }

  function messageNode(msg) {
    if (msg.type === 'system') {
      var sys = document.createElement('div');
      sys.className = 'sys-msg';
      sys.textContent = msg.text;
      return sys;
    }
    var isUser = msg.who === 'user';
    var row = document.createElement('div');
    row.className = 'msg ' + (isUser ? 'is-user' : 'msg-ai');

    row.appendChild(avatarNode(msg.who));

    var body = document.createElement('div');
    body.className = 'msg-body';

    var meta = document.createElement('div');
    meta.className = 'msg-meta';
    var name = document.createElement('b');
    name.textContent = PEOPLE[msg.who].name;
    meta.appendChild(name);
    var role = document.createElement('span');
    var roleText = PEOPLE[msg.who].role ? PEOPLE[msg.who].role + ' · ' : '';
    role.textContent = roleText + (msg.ts ? timeLabel(msg.ts) : '안내');
    meta.appendChild(role);
    if (msg.sim) {
      var tag = document.createElement('span');
      tag.className = 'tag-sim';
      tag.textContent = '시뮬레이션';
      meta.appendChild(tag);
    }
    body.appendChild(meta);

    var bubble = document.createElement('div');
    bubble.className = 'bubble';
    bubble.textContent = msg.text;
    body.appendChild(bubble);

    if (msg.action && msg.action.view && msg.action.label) {
      var act = document.createElement('button');
      act.type = 'button';
      act.className = 'msg-action';
      act.textContent = msg.action.label + ' →';
      act.addEventListener('click', function () { setTab(msg.action.view); });
      body.appendChild(act);
    }

    row.appendChild(body);
    return row;
  }

  function renderChat() {
    if (!chatLog) { return; }
    var roomId = state.currentRoom;
    chatLog.textContent = '';
    var list = state.messages[roomId] || [];

    if (!list.length) {
      var empty = document.createElement('div');
      empty.className = 'chat-empty';
      var b = document.createElement('b');
      b.textContent = ROOMS[roomId].name + '이 조용해요';
      empty.appendChild(b);
      empty.appendChild(document.createTextNode('첫 메시지를 보내 두 비서를 불러 보세요.'));
      chatLog.appendChild(empty);
    } else {
      list.forEach(function (msg) { chatLog.appendChild(messageNode(msg)); });
    }
    chatLog.scrollTop = chatLog.scrollHeight;
    if (typeof updateHandoff === 'function') { updateHandoff(); }
  }

  function setChatHead() {
    var room = ROOMS[state.currentRoom];
    var nameEl = $('#chat-room-name');
    if (nameEl) { nameEl.textContent = room.name; }
    var onEl = $('#chat-on');
    if (onEl) { onEl.textContent = room.members.length; }
  }

  function pushMessage(roomId, msg) {
    var list = state.messages[roomId];
    if (!list) { list = state.messages[roomId] = []; }
    list.push(msg);
    if (list.length > 120) { list.splice(0, list.length - 120); }
    save();
    if (state.currentRoom === roomId) { renderChat(); }
  }

  function switchRoom(roomId) {
    if (!ROOMS[roomId]) { return; }
    state.currentRoom = roomId;
    save();
    $$('[data-pick-room]').forEach(function (btn) {
      btn.classList.toggle('is-on', btn.getAttribute('data-pick-room') === roomId);
    });
    setChatHead();
    renderChat();
  }

  $$('[data-pick-room]').forEach(function (btn) {
    btn.addEventListener('click', function () { switchRoom(btn.getAttribute('data-pick-room')); });
  });

  /* --- mention chips --- */
  $$('[data-mention]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      if (!msgInput) { return; }
      var token = btn.getAttribute('data-mention');
      var start = msgInput.selectionStart || msgInput.value.length;
      var end = msgInput.selectionEnd || msgInput.value.length;
      var before = msgInput.value.slice(0, start);
      var after = msgInput.value.slice(end);
      var needsSpace = before && !/\s$/.test(before);
      msgInput.value = before + (needsSpace ? ' ' : '') + token + ' ' + after;
      var pos = (before + (needsSpace ? ' ' : '') + token + ' ').length;
      msgInput.focus();
      try { msgInput.setSelectionRange(pos, pos); } catch (err) { /* noop */ }
    });
  });

  /* --- sender chips --- */
  function setSender(who) {
    if (!PEOPLE[who]) { return; }
    state.prefs.sender = who;
    save();
    $$('[data-sender]').forEach(function (btn) {
      btn.classList.toggle('is-on', btn.getAttribute('data-sender') === who);
    });
  }

  $$('[data-sender]').forEach(function (btn) {
    btn.addEventListener('click', function () { setSender(btn.getAttribute('data-sender')); });
  });

  /* --- replies --- */
  var REPLY_BANK = {
    exam: {
      pickle: [
        '국시까지 ' + ddayLabel('2027-01-22') + '예요, 성훈 님. 오늘은 성인간호학 20문제 + 해설 정리로 잡아둘게요. 특강 일정도 같이 확인해서 알려드릴게요.'
      ],
      sub: [
        '국시 자료 쪽은 피클이 맡고 있어요. 저는 특강 날짜와 준비물만 따로 정리해서 대회의실에 올려둘게요.'
      ]
    },
    rescene: {
      pickle: [
        '리센느 일정 정리해 둘게요. 멤버십 인증 12/8, 선예매 12/10이에요. 준비물과 결제 수단은 하루 전에 다시 짚어드릴게요.'
      ],
      sub: [
        '선예매는 ' + ddayLabel('2026-12-10') + '이에요. 좌석·가격대 후보를 3개로 추려서 라운지에 메모해 둘게요.'
      ]
    },
    delivery: {
      pickle: [
        '배송 조회해서 도착 예정일 정리해 드릴게요. 송장 번호만 알려주시면 바로 확인할게요.'
      ],
      sub: [
        '택배는 제가 짧게 확인해서 알려드릴게요. 어느 택배사인지 알려주세요.'
      ]
    },
    blog: {
      pickle: [
        '블로그 정보글 초안부터 잡을게요. 주제 하나만 정해 주시면 목차와 도입부까지 만들어 둘게요.'
      ],
      sub: [
        '블로그 쪽은 피클이 총괄이에요. 저는 키워드 후보만 몇 개 찾아서 작업실 카드에 붙여둘게요.'
      ]
    },
    side: {
      pickle: [
        '체험단·공모전 목록 확인해서 마감 임박한 것부터 정리할게요. 신청은 제가 하고, 본인인증만 성훈 님께 부탁드릴게요.'
      ],
      sub: [
        '간단한 퀴즈·응모는 제가 목록만 정리해 둘게요. 마감 지난 건 지우고 남은 것만 올려둘게요.'
      ]
    },
    limit: {
      pickle: [
        'AI한도 탭에서 오늘 쓴 만큼 직접 기록해 두시면 제가 다음 날 브리핑 때 같이 봐드릴게요.'
      ],
      sub: [
        '사용량은 자동으로 안 잡히니까 AI한도 탭에서 슬라이더로 기록해 주세요.'
      ]
    },
    memo: {
      pickle: [
        '메모 탭에 적어두시면 제가 아침에 확인해서 일정으로 옮겨둘게요.'
      ],
      sub: [
        '짧은 건 메모 탭에 남겨 주세요. 제가 보고 정리해 둘게요.'
      ]
    },
    default: {
      pickle: [
        '네, 성훈 님. 확인했어요. 작업실에 카드로 올려두고 순서대로 처리할게요.',
        '알겠습니다. 오늘 안에 정리해서 대회의실에 보고드릴게요.'
      ],
      sub: [
        '네, 제가 빠르게 확인해서 짧게 정리해 둘게요.',
        '확인했어요. 세부 사항은 피클 쪽에 넘기고 저는 목록만 정리할게요.'
      ]
    }
  };

  var CATEGORY_RULES = [
    { key: 'exam', re: /국시|시험|공부|문제집|특강|간호/ },
    { key: 'rescene', re: /리센느|콘서트|단콘|굿즈|응원봉|선예매|시즌그리팅|멤버십|앨범/ },
    { key: 'delivery', re: /배송|택배|주문|도착|송장/ },
    { key: 'blog', re: /블로그|포스팅|클립|콘텐츠|글\s*써/ },
    { key: 'side', re: /체험단|리뷰|공모전|퀴즈|응모|포인트/ },
    { key: 'limit', re: /사용량|한도|크레딧|AI/ },
    { key: 'memo', re: /메모|적어|기록/ }
  ];

  function categorize(text) {
    for (var i = 0; i < CATEGORY_RULES.length; i += 1) {
      if (CATEGORY_RULES[i].re.test(text)) { return CATEGORY_RULES[i].key; }
    }
    return 'default';
  }

  var ACTION_BY_CATEGORY = {
    exam: { label: '비서현황에서 D-Day 보기', view: 'team' },
    rescene: { label: '비서현황에서 D-Day 보기', view: 'team' },
    blog: { label: '작업실에서 카드 보기', view: 'work' },
    side: { label: '작업실에서 카드 보기', view: 'work' },
    limit: { label: 'AI한도에 기록하기', view: 'limits' },
    memo: { label: '메모 탭 열기', view: 'memo' }
  };

  function buildReply(who, text) {
    var cat = categorize(text);
    var bank = REPLY_BANK[cat] && REPLY_BANK[cat][who] ? REPLY_BANK[cat][who] : REPLY_BANK.default[who];
    var body = bank[Math.floor(Math.random() * bank.length)];
    if (cat === 'default') { body += ' 실제 처리는 폰의 피클 앱에서 이어갈게요.'; }
    return { text: body, action: ACTION_BY_CATEGORY[cat] || null };
  }

  function resolveTargets(text) {
    var hasAll = /@all/i.test(text);
    var hasPickle = /@피클|@pickle/i.test(text) || /피클(?!\s*앱)/.test(text);
    var hasSub = /@부계정비서|@부계정|@sub/i.test(text);
    if (hasAll) { return ['pickle', 'sub']; }
    if (hasPickle && hasSub) { return ['pickle', 'sub']; }
    if (hasPickle) { return ['pickle']; }
    if (hasSub) { return ['sub']; }
    return ['pickle', 'sub'];
  }

  function showTyping(names) {
    if (!chatLog) { return; }
    hideTyping();
    typingEl = document.createElement('div');
    typingEl.className = 'msg msg-ai';
    typingEl.appendChild(avatarNode(names[0]));
    var body = document.createElement('div');
    body.className = 'msg-body';
    var meta = document.createElement('div');
    meta.className = 'msg-meta';
    var b = document.createElement('b');
    b.textContent = names.map(function (n) { return PEOPLE[n].name; }).join(' · ');
    meta.appendChild(b);
    var s = document.createElement('span');
    s.textContent = '입력 중…';
    meta.appendChild(s);
    body.appendChild(meta);
    var t = document.createElement('div');
    t.className = 'bubble typing';
    t.innerHTML = '<i></i><i></i><i></i>';
    body.appendChild(t);
    typingEl.appendChild(body);
    chatLog.appendChild(typingEl);
    chatLog.scrollTop = chatLog.scrollHeight;
  }

  function hideTyping() {
    if (typingEl && typingEl.parentNode) { typingEl.parentNode.removeChild(typingEl); }
    typingEl = null;
  }

  function sendMessage(text) {
    var roomId = state.currentRoom;
    var sender = state.prefs.sender;
    var trimmed = text.trim();
    if (!trimmed) { return; }

    pushMessage(roomId, {
      id: uid('m'), who: sender, text: trimmed, ts: Date.now()
    });

    if (sender !== 'user') { return; }

    var targets = resolveTargets(trimmed);
    targets.forEach(function (who, index) {
      var delay = 700 + index * 900;
      var timer = setTimeout(function () {
        hideTyping();
        var reply = buildReply(who, trimmed);
        pushMessage(roomId, {
          id: uid('m'), who: who, text: reply.text, ts: Date.now(), sim: true,
          action: reply.action
        });
      }, delay);
      replyTimers.push(timer);
      showTyping(targets);
    });
  }

  if (composer) {
    composer.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!msgInput) { return; }
      sendMessage(msgInput.value);
      msgInput.value = '';
      msgInput.focus();
      updateHandoff();
    });
  }

  /* --- clear chat (two taps) --- */
  var clearBtn = $('#clear-chat');
  var clearArmed = false;
  var clearTimer = null;
  if (clearBtn) {
    clearBtn.addEventListener('click', function () {
      if (!clearArmed) {
        clearArmed = true;
        clearBtn.textContent = '한 번 더 누르면 비워요';
        clearTimer = setTimeout(function () {
          clearArmed = false;
          clearBtn.textContent = '대화 비우기';
        }, 3000);
        return;
      }
      clearTimeout(clearTimer);
      clearArmed = false;
      clearBtn.textContent = '대화 비우기';
      replyTimers.forEach(function (t) { clearTimeout(t); });
      replyTimers = [];
      hideTyping();
      state.messages[state.currentRoom] = [{
        id: uid('sys'), type: 'system',
        text: ROOMS[state.currentRoom].name + ' 대화를 비웠어요. 새로 시작해 보세요.'
      }];
      save();
      renderChat();
      toast('대화를 비웠어요');
    });
  }

  /* --- copy instruction + open pickle app --- */
  var handoffBtn = $('#copy-instruction');
  var handoffTarget = $('#handoff-target');
  var handoffHint = $('.handoff-hint');

  function lastUserInstruction() {
    var list = state.messages[state.currentRoom] || [];
    for (var i = list.length - 1; i >= 0; i -= 1) {
      if (list[i] && list[i].who === 'user' && typeof list[i].text === 'string' && list[i].text.trim()) {
        return list[i].text.trim();
      }
    }
    return '';
  }

  function instructionToCopy() {
    var typed = msgInput ? msgInput.value.trim() : '';
    return typed || lastUserInstruction();
  }

  function updateHandoff() {
    if (!handoffTarget) { return; }
    var typed = msgInput ? msgInput.value.trim() : '';
    var last = lastUserInstruction();
    var text = typed || last;
    if (!text) {
      handoffTarget.textContent = '복사할 지시가 아직 없어요. 먼저 지시를 입력해 주세요.';
      handoffTarget.removeAttribute('title');
      return;
    }
    var source = typed ? '입력창' : '마지막 지시';
    handoffTarget.textContent = source + ' · ' + text;
    handoffTarget.setAttribute('title', text);
  }

  function legacyCopy(text) {
    try {
      var area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', 'readonly');
      area.style.position = 'fixed';
      area.style.top = '-1000px';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      area.setSelectionRange(0, text.length);
      var ok = document.execCommand('copy');
      document.body.removeChild(area);
      return ok;
    } catch (err) {
      return false;
    }
  }

  function copyText(text) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      return navigator.clipboard.writeText(text).then(function () {
        return true;
      }).catch(function () {
        return legacyCopy(text);
      });
    }
    return Promise.resolve(legacyCopy(text));
  }

  function openPickleApp() {
    var ua = navigator.userAgent || '';
    var isPhone = /Android|iPhone|iPad|iPod/i.test(ua);
    if (!isPhone) {
      if (handoffHint) {
        handoffHint.textContent = 'PC에서는 피클 앱을 직접 열어 붙여넣어 주세요.';
      }
      return;
    }
    setTimeout(function () {
      try { window.location.href = 'pickle://'; } catch (err) { /* 앱이 없으면 안내 유지 */ }
    }, 700);
  }

  if (handoffBtn) {
    handoffBtn.addEventListener('click', function () {
      var text = instructionToCopy();
      if (!text) {
        toast('복사할 지시가 없어요. 먼저 지시를 입력해 주세요.');
        if (msgInput) { msgInput.focus(); }
        return;
      }
      copyText(text).then(function (ok) {
        if (!ok) {
          toast('복사가 안 됐어요. 길게 눌러 직접 복사해 주세요.');
          return;
        }
        toast('복사됐어요! 피클 앱에 붙여넣으세요');
        if (handoffHint) {
          handoffHint.classList.remove('is-warn');
          handoffHint.textContent = '앱이 자동으로 안 열리면 폰에서 피클 앱을 열어 붙여넣어 주세요.';
        }
        openPickleApp();
      });
    });
  }

  if (msgInput) {
    msgInput.addEventListener('input', updateHandoff);
  }

  /* --- app hint --- */
  var appHint = $('#open-app-hint');
  if (appHint) {
    appHint.addEventListener('click', function () {
      toast('폰 홈 화면의 피클 앱을 열고, 같은 내용을 비서에게 말해 주세요.');
    });
  }

  /* ---------------- tasks ---------------- */

  var taskForm = $('#task-form');
  var taskTitle = $('#task-title');
  var taskAssignee = $('#task-assignee');
  var taskDue = $('#task-due');

  function sortTasks(list) {
    var order = { doing: 0, todo: 1, done: 2 };
    return list.slice().sort(function (a, b) {
      if (order[a.status] !== order[b.status]) { return order[a.status] - order[b.status]; }
      if (a.due && b.due) { return a.due < b.due ? -1 : 1; }
      if (a.due) { return -1; }
      if (b.due) { return 1; }
      return b.createdAt - a.createdAt;
    });
  }

  function taskNode(task) {
    var card = document.createElement('article');
    card.className = 'task' + (task.status === 'done' ? ' is-done' : '');
    card.setAttribute('data-id', task.id);

    var top = document.createElement('div');
    top.className = 'task-top';

    var pill = document.createElement('button');
    pill.type = 'button';
    pill.className = 'status-pill';
    pill.setAttribute('data-status', task.status);
    pill.textContent = TASK_STATUS[task.status].label;
    pill.title = '눌러서 상태 바꾸기';
    pill.addEventListener('click', function () {
      task.status = TASK_STATUS[task.status].next;
      save();
      renderTasks();
    });
    top.appendChild(pill);

    var del = document.createElement('button');
    del.type = 'button';
    del.className = 'task-delete';
    del.setAttribute('aria-label', '할 일 삭제');
    del.textContent = '✕';
    del.addEventListener('click', function () {
      state.tasks = state.tasks.filter(function (t) { return t.id !== task.id; });
      save();
      renderTasks();
      toast('할 일을 지웠어요');
    });
    top.appendChild(del);
    card.appendChild(top);

    var title = document.createElement('p');
    title.className = 'task-title';
    title.textContent = task.title;
    card.appendChild(title);

    var foot = document.createElement('div');
    foot.className = 'task-foot';

    if (task.due) {
      var diff = diffDays(task.due);
      var due = document.createElement('span');
      due.className = 'task-due' + (diff < 0 ? ' over' : diff <= 7 ? ' soon' : '');
      due.textContent = (diff === 0 ? '오늘' : diff < 0 ? 'D+' + Math.abs(diff) : 'D-' + diff) + ' · ' + shortDate(task.due);
      foot.appendChild(due);
    } else {
      var blank = document.createElement('span');
      blank.className = 'task-due';
      blank.textContent = '마감 없음';
      foot.appendChild(blank);
    }

    var move = document.createElement('button');
    move.type = 'button';
    move.className = 'task-move';
    move.textContent = task.assignee === 'pickle' ? '→ 부계정' : '→ 피클';
    move.title = '담당자 바꾸기';
    move.addEventListener('click', function () {
      task.assignee = task.assignee === 'pickle' ? 'sub' : 'pickle';
      save();
      renderTasks();
      toast(task.assignee === 'pickle' ? '피클에게 넘겼어요' : '부계정 비서에게 넘겼어요');
    });
    foot.appendChild(move);

    card.appendChild(foot);
    return card;
  }

  function renderTasks() {
    var buckets = { pickle: [], sub: [] };
    state.tasks.forEach(function (t) { if (buckets[t.assignee]) { buckets[t.assignee].push(t); } });

    ['pickle', 'sub'].forEach(function (acc) {
      var holder = $('#col-' + acc);
      if (!holder) { return; }
      holder.textContent = '';
      var list = sortTasks(buckets[acc]);
      if (!list.length) {
        var empty = document.createElement('div');
        empty.className = 'board-empty';
        empty.textContent = acc === 'pickle' ? '맡긴 일이 없어요' : '맡긴 일이 없어요';
        holder.appendChild(empty);
      } else {
        list.forEach(function (t) { holder.appendChild(taskNode(t)); });
      }
      var count = $('#count-' + acc);
      if (count) { count.textContent = list.filter(function (t) { return t.status !== 'done'; }).length; }
    });

    var total = state.tasks.length;
    var done = state.tasks.filter(function (t) { return t.status === 'done'; }).length;
    var text = $('#task-progress-text');
    if (text) { text.textContent = done + ' / ' + total; }
    var fill = $('#task-progress-fill');
    if (fill) { fill.style.width = (total ? Math.round((done / total) * 100) : 0) + '%'; }
  }

  if (taskForm) {
    taskForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var title = taskTitle ? taskTitle.value.trim() : '';
      if (!title) {
        toast('할 일을 먼저 적어 주세요');
        if (taskTitle) { taskTitle.focus(); }
        return;
      }
      state.tasks.push({
        id: uid('t'),
        title: title.slice(0, 120),
        assignee: taskAssignee && taskAssignee.value === 'sub' ? 'sub' : 'pickle',
        status: 'todo',
        due: taskDue && taskDue.value ? taskDue.value : '',
        createdAt: Date.now()
      });
      save();
      renderTasks();
      if (taskTitle) { taskTitle.value = ''; }
      if (taskDue) { taskDue.value = ''; }
      toast('작업실에 카드를 붙였어요');
    });
  }

  /* ---------------- dday ---------------- */

  function renderDday() {
    var grid = $('#dday-grid');
    if (!grid) { return; }
    grid.textContent = '';

    var enriched = EVENTS.map(function (ev) {
      return { ev: ev, diff: diffDays(ev.date) };
    }).sort(function (a, b) {
      var aPast = a.diff < 0;
      var bPast = b.diff < 0;
      if (aPast !== bPast) { return aPast ? 1 : -1; }
      return aPast ? b.diff - a.diff : a.diff - b.diff;
    });

    var nextPicked = false;
    enriched.forEach(function (item) {
      var card = document.createElement('article');
      card.className = 'dday-card';
      var head = document.createElement('div');
      head.className = 'dday-head';

      var label = document.createElement('span');
      label.className = 'dday-label';
      label.textContent = item.ev.label;
      head.appendChild(label);

      if (!nextPicked && item.diff >= 0) {
        card.classList.add('is-next');
        nextPicked = true;
        var flag = document.createElement('span');
        flag.className = 'dday-flag';
        flag.textContent = '다음 일정';
        head.appendChild(flag);
      }
      card.appendChild(head);

      var count = document.createElement('b');
      count.className = 'dday-count';
      count.textContent = item.diff === 0 ? 'D-DAY' : item.diff > 0 ? 'D-' + item.diff : 'D+' + Math.abs(item.diff);
      card.appendChild(count);

      var date = document.createElement('span');
      date.className = 'dday-date';
      date.textContent = item.ev.date.slice(2).replace(/-/g, '.');
      card.appendChild(date);

      var note = document.createElement('span');
      note.className = 'dday-note';
      note.textContent = item.ev.note;
      card.appendChild(note);

      grid.appendChild(card);
    });
  }

  /* ---------------- limits ---------------- */

  function usageState(usage, credits, recorded) {
    if (!recorded) { return { label: '기록 전', cls: '' }; }
    if (usage >= 85) { return { label: '거의 소진', cls: 'danger' }; }
    if (usage >= 60) { return { label: '주의', cls: 'warn' }; }
    return { label: '여유', cls: '' };
  }

  function renderLimits() {
    var totals = 0;
    var creditsSum = 0;
    ['pickle', 'sub'].forEach(function (acc) {
      var data = state.limits[acc];
      var recorded = data.usage > 0 || data.credits > 0;
      var st = usageState(data.usage, data.credits, recorded);

      var gauge = $('#gauge-' + acc);
      if (gauge) {
        gauge.style.width = data.usage + '%';
        gauge.className = 'gauge-fill' + (data.usage >= 85 ? ' danger' : data.usage >= 60 ? ' warn' : '');
      }
      var gnum = $('#gnum-' + acc);
      if (gnum) { gnum.textContent = data.usage + '%'; }
      var stateEl = $('#state-' + acc);
      if (stateEl) {
        stateEl.textContent = st.label;
        stateEl.className = 'limit-state' + (st.cls ? ' ' + st.cls : '');
      }
      var usageVal = $('#val-' + acc + '-usage');
      if (usageVal) { usageVal.textContent = data.usage; }
      var creditVal = $('#val-' + acc + '-credits');
      if (creditVal) { creditVal.textContent = data.credits; }

      var usageRange = $('#usage-' + acc);
      if (usageRange && Number(usageRange.value) !== data.usage) { usageRange.value = data.usage; }
      var creditRange = $('#credit-' + acc);
      if (creditRange && Number(creditRange.value) !== data.credits) { creditRange.value = data.credits; }

      totals += data.usage;
      creditsSum += data.credits;
    });

    var avg = Math.round(totals / 2);
    var sumUsed = $('#sum-used');
    if (sumUsed) { sumUsed.textContent = avg + '%'; }
    var sumFill = $('#sum-fill');
    if (sumFill) { sumFill.style.width = avg + '%'; }
    var sumCredit = $('#sum-credit');
    if (sumCredit) { sumCredit.textContent = creditsSum + ' cr'; }
  }

  function setLimit(acc, field, value) {
    if (!state.limits[acc]) { return; }
    var max = field === 'credits' ? 300 : 100;
    var step = field === 'credits' ? 5 : 1;
    var v = clampNum(value, 0, max, 0);
    if (field === 'credits') { v = Math.round(v / step) * step; }
    state.limits[acc][field] = v;
    save();
    renderLimits();
  }

  $$('.limit-card').forEach(function (card) {
    var acc = card.getAttribute('data-account');
    $$('[data-field]', card).forEach(function (input) {
      if (input.tagName === 'INPUT') {
        input.addEventListener('input', function () {
          setLimit(acc, input.getAttribute('data-field'), input.value);
        });
      } else {
        input.addEventListener('click', function () {
          var field = input.getAttribute('data-field');
          var step = Number(input.getAttribute('data-step')) || 0;
          setLimit(acc, field, (state.limits[acc][field] || 0) + step);
        });
      }
    });
  });

  $$('[data-reset]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var acc = btn.getAttribute('data-reset');
      state.limits[acc] = { usage: 0, credits: 0 };
      save();
      renderLimits();
      toast((acc === 'pickle' ? '피클' : '부계정 비서') + ' 기록을 초기화했어요');
    });
  });

  var resetAll = $('#limits-reset-all');
  var resetAllArmed = false;
  var resetAllTimer = null;
  if (resetAll) {
    resetAll.addEventListener('click', function () {
      if (!resetAllArmed) {
        resetAllArmed = true;
        resetAll.textContent = '한 번 더 누르면 초기화';
        resetAllTimer = setTimeout(function () {
          resetAllArmed = false;
          resetAll.textContent = '전체 초기화';
        }, 3000);
        return;
      }
      clearTimeout(resetAllTimer);
      resetAllArmed = false;
      resetAll.textContent = '전체 초기화';
      state.limits.pickle = { usage: 0, credits: 0 };
      state.limits.sub = { usage: 0, credits: 0 };
      save();
      renderLimits();
      toast('두 계정 기록을 모두 초기화했어요');
    });
  }

  /* ---------------- memos ---------------- */

  var memoForm = $('#memo-form');
  var memoInput = $('#memo-input');
  var memoList = $('#memo-list');

  function sortMemos(list) {
    return list.slice().sort(function (a, b) {
      if (a.pinned !== b.pinned) { return a.pinned ? -1 : 1; }
      if (a.done !== b.done) { return a.done ? 1 : -1; }
      return b.createdAt - a.createdAt;
    });
  }

  function renderMemos() {
    if (!memoList) { return; }
    memoList.textContent = '';
    var list = sortMemos(state.memos);
    var count = $('#memo-count');
    if (count) { count.textContent = state.memos.length + '개'; }

    if (!list.length) {
      var empty = document.createElement('li');
      empty.className = 'memo-empty';
      empty.textContent = '아직 메모가 없어요. 떠오르는 걸 바로 적어 두면 제가 아침에 확인할게요.';
      memoList.appendChild(empty);
      return;
    }

    list.forEach(function (memo) {
      var li = document.createElement('li');
      li.className = 'memo-item' + (memo.pinned ? ' is-pinned' : '') + (memo.done ? ' is-done' : '');

      var check = document.createElement('button');
      check.type = 'button';
      check.className = 'memo-check';
      check.setAttribute('aria-label', memo.done ? '완료 취소' : '완료 표시');
      check.textContent = '✓';
      check.addEventListener('click', function () {
        memo.done = !memo.done;
        save();
        renderMemos();
      });
      li.appendChild(check);

      var body = document.createElement('div');
      body.className = 'memo-body';
      var text = document.createElement('p');
      text.className = 'memo-text';
      text.textContent = memo.text;
      body.appendChild(text);
      var meta = document.createElement('p');
      meta.className = 'memo-meta';
      var created = new Date(memo.createdAt);
      meta.textContent = (memo.pinned ? '📌 고정 · ' : '') + (created.getMonth() + 1) + '월 ' + created.getDate() + '일';
      body.appendChild(meta);
      li.appendChild(body);

      var actions = document.createElement('div');
      actions.className = 'memo-actions';

      var pin = document.createElement('button');
      pin.type = 'button';
      pin.className = 'memo-btn pin';
      pin.setAttribute('aria-label', memo.pinned ? '고정 해제' : '고정');
      pin.textContent = '📌';
      pin.addEventListener('click', function () {
        memo.pinned = !memo.pinned;
        save();
        renderMemos();
      });
      actions.appendChild(pin);

      var del = document.createElement('button');
      del.type = 'button';
      del.className = 'memo-btn';
      del.setAttribute('aria-label', '메모 삭제');
      del.textContent = '✕';
      del.addEventListener('click', function () {
        state.memos = state.memos.filter(function (x) { return x.id !== memo.id; });
        save();
        renderMemos();
        toast('메모를 지웠어요');
      });
      actions.appendChild(del);

      li.appendChild(actions);
      memoList.appendChild(li);
    });
  }

  if (memoForm) {
    memoForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var text = memoInput ? memoInput.value.trim() : '';
      if (!text) {
        toast('메모할 내용을 적어 주세요');
        return;
      }
      state.memos.push({ id: uid('memo'), text: text.slice(0, 200), done: false, pinned: false, createdAt: Date.now() });
      save();
      renderMemos();
      if (memoInput) { memoInput.value = ''; memoInput.focus(); }
      toast('메모를 저장했어요');
    });
  }

  /* ---------------- init ---------------- */

  function init() {
    applyMode(state.prefs.mode);
    applyMotion(state.prefs.motion !== false);
    setSender(state.prefs.sender);

    $$('[data-pick-room]').forEach(function (btn) {
      btn.classList.toggle('is-on', btn.getAttribute('data-pick-room') === state.currentRoom);
    });

    setTab(TABS.indexOf(state.prefs.tab) !== -1 ? state.prefs.tab : 'office', { scroll: false });
    setChatHead();
    renderChat();
    renderTasks();
    renderDday();
    renderLimits();
    renderMemos();

    var todayBadge = $('#today-badge');
    if (todayBadge) { todayBadge.textContent = '오늘 · ' + todayLabel(); }
    var ddayToday = $('#dday-today');
    if (ddayToday) { ddayToday.textContent = todayLabel(); }
    var footerDate = $('#footer-date');
    if (footerDate) { footerDate.textContent = todayLabel(); }
  }

  /* preload basic map only when the user switches, to keep first paint light */
  init();

  window.addEventListener('pagehide', function () { save(); });
})();
