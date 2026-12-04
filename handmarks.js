/*!
 * Handmarks — hand-drawn teacher markings for step-by-step math solutions.
 * Circles, cross-outs, "cross out and write the new number", underlines, notes and arrows
 * drawn over KaTeX math, plus rise/run, distance and midpoint sketches on a coordinate grid.
 * MIT License. Requires KaTeX (https://katex.org) on the page for math rendering.
 */
(function (root) {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  var uid = 0;

  /* ---------- helpers ---------- */
  function renderTex(el, tex) {
    if (root.katex) {
      try {
        // trust only \htmlClass, which is how terms are tagged for marking
        root.katex.render(tex, el, {
          throwOnError: false, displayMode: true, strict: false,
          trust: function (ctx) { return ctx.command === '\\htmlClass'; }
        });
        return;
      } catch (e) { /* fall through */ }
    }
    el.textContent = tex;
  }
  function rel(el, host) {
    var a = el.getBoundingClientRect(), b = host.getBoundingClientRect();
    return { x: a.left - b.left, y: a.top - b.top, w: a.width, h: a.height,
             cx: a.left - b.left + a.width / 2, cy: a.top - b.top + a.height / 2 };
  }
  function svgEl(tag, attrs, cls) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) if (attrs[k] != null) e.setAttribute(k, attrs[k]);
    if (cls) e.setAttribute('class', cls);
    return e;
  }
  function arrowMarker(svg, color) {
    var id = 'hm-ah-' + String(color).replace(/[^a-z0-9]/gi, '');
    if (svg.querySelector('#' + id)) return id;
    var defs = svg.querySelector('defs') || svg.appendChild(svgEl('defs', {}));
    var m = svgEl('marker', { id: id, viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse' });
    m.appendChild(svgEl('path', { d: 'M0 0L10 5L0 10z', fill: color }));
    defs.appendChild(m);
    return id;
  }
  // seeded wobble, so a mark looks hand-drawn but the same every time it plays
  function wobble(key) {
    var seed = 0; key = String(key || '');
    for (var q = 0; q < key.length; q++) seed = (seed * 31 + key.charCodeAt(q)) % 9973;
    return function () { seed = (seed * 9301 + 49297) % 233280; return seed / 233280 - 0.5; };
  }

  /* ---------- marks on a math step ----------
     fx = { kind, target, color, ... }
       circle | box     loop around a term
       strike           pen stroke through a term (term turns gray)
       cancelto         strike, then write fx.to above it
       underline        wavy line under a term
       note             handwritten fx.text above or below (fx.side) a term
       arrow            curved arrow from fx.from to fx.to (fx.side 'above' | 'below')
       color            recolor a term
     Terms are tagged in TeX with \htmlClass{t-name}{...}; target is that class name. */
  function mark(stepEl, fx) {
    var svg = stepEl.querySelector('svg.hm-fx');
    if (!svg || !stepEl.isConnected) return;
    var color = fx.color || '#C0392B';
    var term = function (cls) { return cls ? stepEl.querySelector('.' + cls) : null; };
    var rnd = wobble((fx.target || fx.from || '') + fx.kind);
    var pen = function (d, w) {
      return svg.appendChild(svgEl('path', { d: d, fill: 'none', stroke: color, 'stroke-width': w,
        'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, 'hm-draw'));
    };
    var hand = function (x, y, text, size, anchor) {
      var t = svgEl('text', { x: x, y: y, fill: color, 'font-size': size || 15, 'text-anchor': anchor || 'start' }, 'hm-hand hm-fade');
      t.textContent = text; return svg.appendChild(t);
    };
    var t, r;

    if (fx.kind === 'color') { t = term(fx.target); if (t) t.style.color = color; return; }

    if (fx.kind === 'circle' || fx.kind === 'box') {
      t = term(fx.target); if (!t) return; r = rel(t, stepEl);
      // a teacher's loop: starts at the top and overshoots a little
      var cx = r.x + r.w / 2, cy = r.y + r.h / 2, rx = r.w / 2 + 8, ry = r.h / 2 + 6, pts = [];
      for (var k = 0; k <= 26; k++) {
        var ang = -Math.PI / 2 + k / 24 * Math.PI * 2, j = 1 + rnd() * 0.06;
        pts.push((cx + Math.cos(ang) * rx * j).toFixed(1) + ' ' + (cy + Math.sin(ang) * ry * j).toFixed(1));
      }
      svg.appendChild(svgEl('ellipse', { cx: cx, cy: cy, rx: rx, ry: ry, fill: color, 'fill-opacity': 0.1 }, 'hm-fade'));
      pen('M' + pts.join(' L'), 2);
      return;
    }

    if (fx.kind === 'strike' || fx.kind === 'cancelto') {
      t = term(fx.target); if (!t) return; r = rel(t, stepEl);
      // quick stroke from bottom-left to top-right, slightly bowed
      var x1 = r.x - 3 + rnd() * 2, y1 = r.y + r.h + 2 + rnd() * 2, x2 = r.x + r.w + 3 + rnd() * 2, y2 = r.y - 2 + rnd() * 2,
          mx = (x1 + x2) / 2 + rnd() * 3, my = (y1 + y2) / 2 + 3 + rnd() * 2;
      pen('M' + x1.toFixed(1) + ' ' + y1.toFixed(1) + ' Q' + mx.toFixed(1) + ' ' + my.toFixed(1) + ' ' + x2.toFixed(1) + ' ' + y2.toFixed(1), 2.6);
      setTimeout(function () { t.style.color = '#bbb'; }, 500);
      if (fx.kind === 'cancelto' && fx.to != null) setTimeout(function () { hand(x2 + 1, r.y - 4, String(fx.to), 15); }, 650);
      return;
    }

    if (fx.kind === 'underline') {
      t = term(fx.target); if (!t) return; r = rel(t, stepEl);
      var yb = r.y + r.h + 4;
      pen('M' + (r.x - 2) + ' ' + (yb + rnd() * 2).toFixed(1) + ' Q' + (r.x + r.w / 2) + ' ' + (yb + 3) + ' ' + (r.x + r.w + 2) + ' ' + (yb + rnd() * 2).toFixed(1), 2.2);
      return;
    }

    if (fx.kind === 'note') {
      t = term(fx.target); if (!t) return; r = rel(t, stepEl);
      hand(r.x + r.w / 2, fx.side === 'above' ? r.y - 6 : r.y + r.h + 17, fx.text || '', 14, 'middle');
      return;
    }

    if (fx.kind === 'arrow') {
      var a = term(fx.from), c = term(fx.to); if (!a || !c) return;
      var ra = rel(a, stepEl), rb = rel(c, stepEl), up = fx.side !== 'below';
      var y0 = up ? ra.y - 4 : ra.y + ra.h + 4, yE = up ? rb.y - 4 : rb.y + rb.h + 4,
          lift = (up ? -1 : 1) * Math.max(22, Math.abs(rb.cx - ra.cx) * 0.35);
      var id = arrowMarker(svg, color);
      var p = pen('M' + ra.cx + ' ' + y0 + ' Q' + ((ra.cx + rb.cx) / 2) + ' ' + (y0 + lift) + ' ' + rb.cx + ' ' + yE, 2.2);
      p.setAttribute('marker-end', 'url(#' + id + ')');
    }
  }

  /* ---------- coordinate grid ----------
     grid({lo, hi, size, points:[[x,y],...], line:[[x1,y1],[x2,y2]]}) -> SVG string.
     The grid records its scale in a .hm-coordmap element so figure marks can find points. */
  function grid(o) {
    var lo = o.lo, hi = o.hi, S = o.size || 240, P = 26, W = S + 2 * P, cid = 'hm-clip-' + (++uid);
    var X = function (n) { return P + (n - lo) / (hi - lo) * S; }, Y = function (n) { return P + S - (n - lo) / (hi - lo) * S; };
    var s = '<svg xmlns="' + NS + '" viewBox="0 0 ' + W + ' ' + W + '" class="hm-grid" style="overflow:visible">';
    s += '<defs><clipPath id="' + cid + '"><rect x="' + P + '" y="' + P + '" width="' + S + '" height="' + S + '"/></clipPath></defs>';
    for (var n = Math.ceil(lo); n <= hi; n++) {
      s += '<line x1="' + X(n) + '" y1="' + P + '" x2="' + X(n) + '" y2="' + (P + S) + '" stroke="#e3e8ef"/>';
      s += '<line x1="' + P + '" y1="' + Y(n) + '" x2="' + (P + S) + '" y2="' + Y(n) + '" stroke="#e3e8ef"/>';
      if (n !== 0 && hi - lo <= 14) {
        if (lo <= 0 && 0 <= hi) {
          s += '<text x="' + X(n) + '" y="' + (Y(0) + 13) + '" font-size="9" text-anchor="middle" fill="#888">' + n + '</text>';
          s += '<text x="' + (X(0) - 5) + '" y="' + (Y(n) + 3) + '" font-size="9" text-anchor="end" fill="#888">' + n + '</text>';
        }
      }
    }
    if (lo <= 0 && 0 <= hi) {
      s += '<line x1="' + X(0) + '" y1="' + P + '" x2="' + X(0) + '" y2="' + (P + S) + '" stroke="#555" stroke-width="1.4"/>';
      s += '<line x1="' + P + '" y1="' + Y(0) + '" x2="' + (P + S) + '" y2="' + Y(0) + '" stroke="#555" stroke-width="1.4"/>';
    }
    if (o.line && o.line.length === 2) {
      var a = o.line[0], b = o.line[1], dx = b[0] - a[0], dy = b[1] - a[1], span = (hi - lo) * 2;
      var L = Math.hypot(dx, dy) || 1;
      s += '<line clip-path="url(#' + cid + ')" x1="' + X(a[0] - dx / L * span) + '" y1="' + Y(a[1] - dy / L * span) +
           '" x2="' + X(b[0] + dx / L * span) + '" y2="' + Y(b[1] + dy / L * span) + '" stroke="#1b4f94" stroke-width="2" opacity=".55"/>';
    }
    (o.points || []).forEach(function (pt) {
      s += '<circle cx="' + X(pt[0]) + '" cy="' + Y(pt[1]) + '" r="4.5" fill="#1b4f94"/>';
      s += '<text x="' + (X(pt[0]) - 7) + '" y="' + (Y(pt[1]) - 8) + '" font-size="11" text-anchor="end" fill="#1b4f94" font-weight="700">(' + pt[0] + ', ' + pt[1] + ')</text>';
    });
    s += '<g class="hm-coordmap" data-lo="' + lo + '" data-hi="' + hi + '" data-ox="' + P + '" data-oy="' + P + '" data-s="' + S + '"></g></svg>';
    return s;
  }

  /* ---------- marks on a grid figure ----------
     'riserun:x1:y1:x2:y2'   run arrow across, then rise arrow up/down, labeled
     'legs:x1:y1:x2:y2'      right-triangle legs for the distance formula, then the distance d
     'midpoint:x1:y1:x2:y2'  segment, matching tick marks on each half, and M at the middle */
  function markFigure(figEl, sel) {
    if (!figEl || !sel) return;
    var svg = figEl.querySelector('svg'); if (!svg) return;
    svg.querySelectorAll('.hm-hl').forEach(function (e) { e.remove(); });
    var cm = svg.querySelector('.hm-coordmap'); if (!cm) return;
    var parts = String(sel).split(':'), mode = parts[0], q = parts.slice(1).map(Number);
    if (q.length < 4 || q.some(isNaN)) return;
    var lo = +cm.getAttribute('data-lo'), hi = +cm.getAttribute('data-hi'), ox = +cm.getAttribute('data-ox'),
        oy = +cm.getAttribute('data-oy'), S = +cm.getAttribute('data-s');
    var X = function (n) { return ox + (n - lo) / (hi - lo) * S; }, Y = function (n) { return oy + S - (n - lo) / (hi - lo) * S; };
    var path = function (d, color, w, extra) {
      var e = svgEl('path', { d: d, stroke: color, 'stroke-width': w || 2.4, fill: 'none', 'stroke-linecap': 'round' }, 'hm-hl hm-fig-draw' + (extra ? ' ' + extra : ''));
      return svg.appendChild(e);
    };
    var text = function (x, y, t, color, anchor) {
      var e = svgEl('text', { x: x, y: y, fill: color, 'font-size': 13, 'text-anchor': anchor || 'middle' }, 'hm-hl hm-hand hm-fade');
      e.textContent = t; return svg.appendChild(e);
    };
    var later = function (ms, f) { setTimeout(function () { if (svg.isConnected) f(); }, ms); };
    var head = function (xa, ya, xb, yb) {
      var ang = Math.atan2(yb - ya, xb - xa), L = 7;
      return ' M' + (xb - L * Math.cos(ang - 0.45)) + ' ' + (yb - L * Math.sin(ang - 0.45)) + ' L' + xb + ' ' + yb +
             ' L' + (xb - L * Math.cos(ang + 0.45)) + ' ' + (yb - L * Math.sin(ang + 0.45));
    };
    var ax = X(q[0]), ay = Y(q[1]), bx = X(q[2]), by = Y(q[3]);
    var RUN = '#2F80ED', RISE = '#E67E22', RED = '#C0392B';

    if (mode === 'riserun') {
      var run = q[2] - q[0], rise = q[3] - q[1], cx = bx, cy = ay;
      path('M' + ax + ' ' + ay + ' Q' + ((ax + cx) / 2) + ' ' + (ay + 3) + ' ' + cx + ' ' + cy + head(ax, ay, cx, cy), RUN);
      text((ax + cx) / 2, ay + (rise >= 0 ? 20 : -10), 'run ' + run, RUN);
      later(700, function () {
        path('M' + cx + ' ' + cy + ' Q' + (cx + 3) + ' ' + ((cy + by) / 2) + ' ' + bx + ' ' + by + head(cx, cy, bx, by), RISE);
        text(cx + (run >= 0 ? 7 : -7), (cy + by) / 2 + 4, 'rise ' + rise, RISE, run >= 0 ? 'start' : 'end');
      });
      return;
    }
    if (mode === 'legs') {
      var dx = Math.abs(q[2] - q[0]), dy = Math.abs(q[3] - q[1]), lx = bx, ly = ay;
      path('M' + ax + ' ' + ay + ' Q' + ((ax + lx) / 2) + ' ' + (ay + 2.5) + ' ' + lx + ' ' + ly, RUN, 2.6);
      if (dx) text(ax + (lx - ax) * 0.55, ay + (by < ay ? 17 : -8), 'across ' + dx, RUN);
      later(650, function () {
        path('M' + lx + ' ' + ly + ' Q' + (lx + 2.5) + ' ' + ((ly + by) / 2) + ' ' + bx + ' ' + by, RISE, 2.6);
        if (dy) text(lx + (bx >= ax ? 7 : -7), (ly + by) / 2 + 4, (by < ay ? 'up ' : 'down ') + dy, RISE, bx >= ax ? 'start' : 'end');
        if (dx && dy) {
          var sx = (bx >= ax ? -1 : 1) * 8, sy = (by < ay ? -1 : 1) * 8;
          path('M' + (lx + sx) + ' ' + ly + ' L' + (lx + sx) + ' ' + (ly + sy) + ' L' + lx + ' ' + (ly + sy), '#555', 1.3);
        }
      });
      later(1300, function () {
        if (!dx || !dy) return;
        path('M' + ax + ' ' + ay + ' L' + bx + ' ' + by, RED, 2.2);
        text((ax + bx) / 2 + (bx >= ax ? -10 : 10), (ay + by) / 2 + (by < ay ? -6 : 14), 'd', RED, bx >= ax ? 'end' : 'start');
      });
      return;
    }
    if (mode === 'midpoint') {
      var mx = (ax + bx) / 2, my = (ay + by) / 2, L = Math.hypot(bx - ax, by - ay) || 1, nx = -(by - ay) / L * 6, ny = (bx - ax) / L * 6;
      path('M' + ax + ' ' + ay + ' L' + bx + ' ' + by, '#1b4f94', 2);
      later(600, function () {
        [[(ax + mx) / 2, (ay + my) / 2], [(mx + bx) / 2, (my + by) / 2]].forEach(function (t) {
          path('M' + (t[0] - nx) + ' ' + (t[1] - ny) + ' L' + (t[0] + nx) + ' ' + (t[1] + ny), RED, 2.4);
        });
      });
      later(1200, function () {
        svg.appendChild(svgEl('circle', { cx: mx, cy: my, r: 5.5, fill: RED }, 'hm-hl hm-fade'));
        text(mx + 9, my - 8, 'M(' + (q[0] + q[2]) / 2 + ', ' + (q[1] + q[3]) / 2 + ')', RED, 'start');
      });
    }
  }

  /* ---------- step player ----------
     script = { figure: '<svg…>' (optional, e.g. from Handmarks.grid),
                steps: [{ tex, note, fx:[…], fig:'riserun:…' }] } */
  function Player(host, script, opts) {
    this.host = host; this.script = script || { steps: [] }; this.opts = opts || {};
    this.timers = []; this.i = 0;
    this.reset();
  }
  Player.prototype.reset = function () {
    this.pause(); this.i = 0;
    this.host.classList.add('hm');
    this.host.innerHTML = '';
    this.fig = null;
    if (this.script.figure) {
      this.fig = document.createElement('div'); this.fig.className = 'hm-fig';
      this.fig.innerHTML = this.script.figure; this.host.appendChild(this.fig);
    }
    this.list = document.createElement('div'); this.list.className = 'hm-steps';
    this.host.appendChild(this.list);
  };
  Player.prototype.later = function (ms, f) { this.timers.push(setTimeout(f, ms)); };
  Player.prototype.showStep = function () {
    var s = this.script.steps[this.i++]; if (!s) return 0;
    var step = document.createElement('div'); step.className = 'hm-step';
    var math = document.createElement('div'); math.className = 'hm-math';
    step.appendChild(math);
    if (s.note) { var n = document.createElement('div'); n.className = 'hm-note'; n.textContent = s.note; step.appendChild(n); }
    var svg = svgEl('svg', {}, 'hm-fx'); step.appendChild(svg);
    this.list.appendChild(step);
    renderTex(math, s.tex || '');
    var self = this, fx = s.fx || [], gap = this.opts.markGap || 750;
    if (s.fig && this.fig) this.later(200, function () { markFigure(self.fig, s.fig); });
    fx.forEach(function (f, k) { self.later(350 + k * gap, function () { mark(step, f); }); });
    return 900 + fx.length * gap + (s.fig ? 1400 : 0);
  };
  Player.prototype.play = function () {
    var self = this;
    if (this.i >= this.script.steps.length) this.reset();
    this.pause();
    (function go() {
      var wait = self.showStep();
      if (!wait) { if (self.opts.onDone) self.opts.onDone(); return; }
      self.later(wait, go);
    })();
  };
  Player.prototype.next = function () { this.pause(); return this.showStep() > 0; };
  Player.prototype.replay = function () { this.reset(); this.play(); };
  Player.prototype.pause = function () { this.timers.forEach(clearTimeout); this.timers = []; };

  root.Handmarks = {
    version: '0.1.0',
    mark: mark, markFigure: markFigure, grid: grid,
    player: function (host, script, opts) { return new Player(host, script, opts); }
  };
})(typeof window !== 'undefined' ? window : this);
