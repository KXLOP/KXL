(function () {
  "use strict";

  /* ---------- Safe storage helpers ---------- */
  function store(key, val) { try { localStorage.setItem(key, val); } catch (e) {} }
  function read(key) { try { return localStorage.getItem(key); } catch (e) { return null; } }

  /* ---------- Theme ---------- */
  var root = document.documentElement;
  var themeBtn = document.getElementById("themeBtn");
  var saved = read("theme");
  var prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
  setTheme(saved || (prefersDark ? "dark" : "light"));

  function setTheme(t) {
    root.setAttribute("data-theme", t);
    themeBtn.textContent = t === "dark" ? "☀" : "☾";
  }
  themeBtn.addEventListener("click", function () {
    var next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
    setTheme(next);
    store("theme", next);
  });

  /* ---------- Mobile menu ---------- */
  var menu = document.getElementById("menu");
  var menuBtn = document.getElementById("menuBtn");
  menuBtn.addEventListener("click", function () {
    var open = menu.classList.toggle("open");
    menuBtn.setAttribute("aria-expanded", open);
  });
  menu.addEventListener("click", function (e) {
    if (e.target.tagName === "A") {
      menu.classList.remove("open");
      menuBtn.setAttribute("aria-expanded", "false");
    }
  });

  /* ---------- Photo fallback ---------- */
  var photo = document.getElementById("photo");
  var ring = photo.parentElement;
  function noPhoto() { ring.classList.add("no-photo"); }
  photo.addEventListener("error", noPhoto);
  if (photo.complete && photo.naturalWidth === 0) noPhoto();

  /* ---------- Footer year ---------- */
  document.getElementById("year").textContent = new Date().getFullYear();

  /* ---------- Contact form (opens an email draft) ---------- */
  var form = document.getElementById("contactForm");
  var formMsg = document.getElementById("formMsg");
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var name = form.name.value.trim();
    var email = form.email.value.trim();
    var message = form.message.value.trim();
    if (!name || !message || !/^\S+@\S+\.\S+$/.test(email)) {
      formMsg.textContent = "Please fill in your name, a valid email and a message.";
      return;
    }
    var subject = encodeURIComponent("Message from " + name);
    var body = encodeURIComponent(message + "\n\n— " + name + " (" + email + ")");
    formMsg.textContent = "Opening your email app…";
    window.location.href = "mailto:kushalnjr10@gmail.com?subject=" + subject + "&body=" + body;
  });

  /* ---------- Game 1: Match the pairs ---------- */
  var cards = [
    { icon: "🎨", label: "Design" },
    { icon: "📣", label: "Advertising" },
    { icon: "🌐", label: "Websites" },
    { icon: "🤝", label: "Teamwork" },
    { icon: "🧭", label: "Travel" },
    { icon: "🗂️", label: "Records" },
    { icon: "💬", label: "Talking" },
    { icon: "💡", label: "Ideas" }
  ];
  var board = document.getElementById("board");
  var movesEl = document.getElementById("moves");
  var bestEl = document.getElementById("best");
  var memMsg = document.getElementById("memMsg");
  var first = null, lock = false, moves = 0, matched = 0;
  var best = parseInt(read("memBest"), 10) || 0;
  if (best) bestEl.textContent = best;

  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function newMemory() {
    board.innerHTML = "";
    first = null; lock = false; moves = 0; matched = 0;
    movesEl.textContent = "0";
    memMsg.textContent = "";
    shuffle(cards.concat(cards)).forEach(function (c) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "tile";
      b.dataset.key = c.label;
      b.setAttribute("aria-label", "Hidden card");
      b.innerHTML =
        '<span class="tile-inner">' +
        '<span class="face front">?</span>' +
        '<span class="face back"><span>' + c.icon + '</span><small>' + c.label + '</small></span>' +
        '</span>';
      b.addEventListener("click", function () { flip(b); });
      board.appendChild(b);
    });
  }

  function flip(tile) {
    if (lock || tile.classList.contains("flipped") || tile.classList.contains("matched")) return;
    tile.classList.add("flipped");
    tile.setAttribute("aria-label", tile.dataset.key);
    if (!first) { first = tile; return; }
    moves++;
    movesEl.textContent = moves;
    if (first.dataset.key === tile.dataset.key) {
      first.classList.add("matched"); tile.classList.add("matched");
      first = null; matched++;
      if (matched === cards.length) finishMemory();
    } else {
      lock = true;
      var a = first; first = null;
      setTimeout(function () {
        a.classList.remove("flipped"); tile.classList.remove("flipped");
        a.setAttribute("aria-label", "Hidden card"); tile.setAttribute("aria-label", "Hidden card");
        lock = false;
      }, 800);
    }
  }

  function finishMemory() {
    var text = "You did it in " + moves + " moves!";
    if (!best || moves < best) {
      best = moves; store("memBest", best); bestEl.textContent = best;
      text += " New best score.";
    }
    memMsg.textContent = text;
  }
  document.getElementById("memReset").addEventListener("click", newMemory);
  newMemory();

  /* ---------- Game 2: Catch the bright ideas ---------- */
  var arena = document.getElementById("arena");
  var startBtn = document.getElementById("popStart");
  var timeEl = document.getElementById("time");
  var scoreEl = document.getElementById("score");
  var popBestEl = document.getElementById("popBest");
  var popMsg = document.getElementById("popMsg");
  var popBest = parseInt(read("popBest"), 10) || 0;
  var score = 0, timeLeft = 20, running = false, tick = null, spawn = null;
  popBestEl.textContent = popBest;

  function startPop() {
    score = 0; timeLeft = 20; running = true;
    scoreEl.textContent = "0"; timeEl.textContent = "20";
    popMsg.textContent = "";
    startBtn.style.display = "none";
    clearBulbs();
    spawnBulb();
    spawn = setInterval(spawnBulb, 650);
    tick = setInterval(function () {
      timeLeft--;
      timeEl.textContent = timeLeft;
      if (timeLeft <= 0) endPop();
    }, 1000);
  }

  function clearBulbs() {
    Array.prototype.slice.call(arena.querySelectorAll(".bulb")).forEach(function (b) { b.remove(); });
  }

  function spawnBulb() {
    if (!running) return;
    var b = document.createElement("button");
    b.type = "button";
    b.className = "bulb";
    b.setAttribute("aria-label", "Bright idea");
    b.textContent = "💡";
    var w = arena.clientWidth - 56, h = arena.clientHeight - 56;
    b.style.left = Math.max(0, Math.random() * w) + "px";
    b.style.top = Math.max(0, Math.random() * h) + "px";
    b.addEventListener("click", function () {
      if (!running) return;
      score++; scoreEl.textContent = score;
      b.remove();
    });
    arena.appendChild(b);
    setTimeout(function () { b.remove(); }, 1400);
  }

  function endPop() {
    running = false;
    clearInterval(tick); clearInterval(spawn);
    clearBulbs();
    var text = "Time's up! You caught " + score + ".";
    if (score > popBest) {
      popBest = score; store("popBest", popBest); popBestEl.textContent = popBest;
      text += " New best score.";
    }
    popMsg.textContent = text;
    startBtn.textContent = "Play again";
    startBtn.style.display = "";
  }
  startBtn.addEventListener("click", startPop);
})();
