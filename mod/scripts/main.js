const languages = new WeakMap();
const messages = {
  es: {
    direct: "Revelar",
    auto: "Deducir",
    stop: "Detener",
    changed: "Las pistas han cambiado",
    conflict: "Pistas contradictorias",
    empty: "No hay combinaciones válidas",
    submit: "No se pudo enviar la respuesta",
  },
  zh: {
    direct: "直接破解",
    auto: "自动推理",
    stop: "停止推理",
    changed: "反馈已变化",
    conflict: "反馈冲突",
    empty: "无可行组合",
    submit: "无法提交",
  },
  en: {
    direct: "Reveal & Win",
    auto: "Auto Solve",
    stop: "Stop",
    changed: "Feedback changed",
    conflict: "Conflicting feedback",
    empty: "No valid combinations",
    submit: "Unable to submit the guess",
  },
};
function words(g) {
  const id = languages.get(g)?.getCurrentLanguage?.();
  if (id === 2 || id === "es") return messages.es;
  if (id === 1 || id === "zh") return messages.zh;
  if (id === 0 || id === "en") return messages.en;
  const text =
    g.confirmLabel?.string ||
    g.stepTitleLabel?.string ||
    g.faultLabel?.string ||
    "";
  return !text || /[\u3400-\u9fff]/.test(text) ? messages.zh : messages.en;
}
function captions(g, s) {
  const m = words(g);
  if (s.language === m && s.busy === !!s.running) return;
  s.language = m;
  s.busy = !!s.running;
  s.direct.fontSize = m === messages.en ? 19 : 26;
  s.label.fontSize = m === messages.en ? 22 : 26;
  s.direct.string = m.direct;
  s.label.string = s.running ? m.stop : m.auto;
}

function planner(g) {
  const pool = g.MergeFeatures.filter(
    (m) => g.BasePlants.includes(m.PlantA) && g.BasePlants.includes(m.PlantB),
  )
    .slice()
    .sort((a, b) => String(a.Target).localeCompare(String(b.Target)));
  const ids = pool.map((_, i) => i);
  const domains = g.MergedCards.map((c) =>
    c.isCorrect()
      ? ids.filter((i) => pool[i].Target === c.currentPlant)
      : ids.slice(),
  );
  const required = new Set();
  const half = pool.map((a) => pool.map((b) => a.judgeHalf(b)));
  function observe(q, cards) {
    cards.forEach((c, i) => {
      const x = q[i],
        sign = c.currentSign;
      if (c.currentPlant !== pool[x].Target || ![2, 3, 4, 5].includes(sign))
        throw Error(words(g).changed);
      if (sign === 3) required.add(x);
      if (sign === 2 || sign === 5)
        for (let j = 0; j < domains.length; j++)
          domains[j] = domains[j].filter((y) => y !== x);
      domains[i] = domains[i].filter((y) =>
        sign === 4
          ? y === x
          : y !== x && (sign === 3 || half[y][x] === (sign === 5)),
      );
    });
  }
  function shuffle(a) {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  function next() {
    const slots = domains
      .map((_, i) => i)
      .sort((i, j) => domains[i].length - domains[j].length);
    const rows = [],
      seen = new Set(),
      row = [];
    let budget = 30000;
    function visit(k) {
      if (--budget < 0 || rows.length >= 1600) return;
      if (k === slots.length) {
        for (const x of required) if (!row.includes(x)) return;
        rows.push(row.slice());
        return;
      }
      const i = slots[k];
      for (const x of domains[i])
        if (!row.includes(x)) {
          row[i] = x;
          visit(k + 1);
          row[i] = undefined;
          if (budget < 0 || rows.length >= 1600) return;
        }
    }
    visit(0);
    if (budget < 0 || rows.length >= 1600) {
      rows.length = 0;
      // Match mandatory plants first, then fill empty slots by augmenting paths.
      for (let r = 0; r < 650; r++) {
        const a = [],
          owner = new Map(),
          order = shuffle(slots.slice());
        function place(x, used) {
          for (const i of order)
            if (!used.has(i) && domains[i].includes(x)) {
              used.add(i);
              if (a[i] === undefined || place(a[i], used)) {
                a[i] = x;
                return true;
              }
            }
          return false;
        }
        for (const x of required)
          if (!place(x, new Set())) throw Error(words(g).conflict);
        a.forEach((x, i) => owner.set(x, i));
        function fill(i, used) {
          for (const x of shuffle(domains[i].slice()))
            if (!used.has(x)) {
              used.add(x);
              if (!owner.has(x) || fill(owner.get(x), used)) {
                owner.set(x, i);
                a[i] = x;
                return true;
              }
            }
          return false;
        }
        for (const i of order)
          if (a[i] === undefined && !fill(i, new Set()))
            throw Error(words(g).empty);
        const key = a.join(",");
        if (!seen.has(key)) {
          seen.add(key);
          rows.push(a);
        }
      }
    }
    if (!rows.length) throw Error(words(g).empty);
    // Compare total rounded payouts across equally weighted candidate secrets.
    const base = g.BasePlants.length * slots.length;
    const reward = (t) =>
      Math.round(base * Math.pow(Math.E, -Math.pow(t / 8, 2)));
    const start = Number(g.step || 0) + 1;
    function feedback(q, a) {
      let k = 0;
      for (let i = 0; i < a.length; i++)
        k =
          k * 4 +
          (q[i] === a[i] ? 0 : a.includes(q[i]) ? 1 : half[a[i]][q[i]] ? 2 : 3);
      return k;
    }
    function split(set, q) {
      const groups = new Map();
      for (const a of set) {
        const k = feedback(q, a);
        if (!groups.has(k)) groups.set(k, []);
        groups.get(k).push(a);
      }
      return groups;
    }
    function rank(set, limit, choices = set) {
      const list = [];
      for (const q of choices.slice(0, limit)) {
        const counts = new Map();
        let cost = 0;
        for (const a of set) {
          const k = feedback(q, a),
            n = counts.get(k) || 0;
          counts.set(k, n + 1);
          cost += 2 * n + 1;
        }
        list.push({ q, cost });
      }
      return list.sort((a, b) => a.cost - b.cost);
    }
    const memo = new Map();
    const index = new Map(rows.map((a, i) => [a, i]));
    function payout(set, q, t) {
      let sum = 0;
      for (const [key, group] of split(set, q)) {
        if (key === 0) sum += reward(t);
        else if (group.length === set.length) return -1;
        else sum += future(group, t + 1);
      }
      return sum;
    }
    function future(set, t) {
      if (set.length === 1 || !reward(t)) return reward(t);
      if (set.length === 2) return reward(t) + reward(t + 1);
      // Exact recursion within remaining-answer guesses for small branches.
      if (set.length <= 7) {
        const key = t + ":" + set.map((a) => index.get(a)).join(",");
        if (memo.has(key)) return memo.get(key);
        let best = 0;
        for (const q of set) {
          best = Math.max(best, payout(set, q, t));
          if (best === reward(t) + (set.length - 1) * reward(t + 1)) break;
        }
        memo.set(key, best);
        return best;
      }
      // Roll forward with a bounded search for a separating guess.
      return payout(set, rank(set, 12)[0].q, t);
    }
    const ranked = rank(shuffle(rows), 180);
    let best = ranked[0].q,
      high = -1;
    if (!reward(start + 1)) return best;
    for (const { q } of ranked.slice(0, rows.length <= 32 ? 32 : 12)) {
      const score = payout(rows, q, start);
      if (score > high) {
        best = q;
        high = score;
      }
      if (high === reward(start) + (rows.length - 1) * reward(start + 1)) break;
    }

    // A probe can be ruled out as an answer yet distinguish several secrets.
    // It cannot win this turn, so skip it if even perfect separation cannot help.
    if (high < rows.length * reward(start + 1) && rows.length > 2) {
      const probes = [];
      const flexible = slots.filter(
        (i) => domains[i].length > 1 && !g.MergedCards[i].isCorrect(),
      );
      const n = rows.length < 60 ? 160 : 72;
      for (let k = 0; k < n && flexible.length; k++) {
        const q = rows[k % rows.length].slice();
        const count = 1 + (k % flexible.length);
        for (const i of shuffle(flexible).slice(0, count)) {
          const options = k % 2 ? ids : domains[i];
          const startAt = Math.floor(Math.random() * options.length);
          for (let j = 0; j < options.length; j++) {
            const x = options[(startAt + j) % options.length];
            if (!q.includes(x)) {
              q[i] = x;
              break;
            }
          }
        }
        probes.push(q);
      }
      for (const { q } of rank(rows, n, probes).slice(0, 6)) {
        const score = payout(rows, q, start);
        if (score > high) {
          best = q;
          high = score;
        }
      }
    }
    return best;
  }
  return { next, observe, targets: (q) => q.map((x) => pool[x].Target) };
}

export function setup(ctx) {
  const buttons = new Map();
  let live = true;
  ctx.events.onDispose(() => {
    live = false;
    for (const g of buttons.keys()) destroy(g);
    buttons.clear();
  });

  function submit(g, codes) {
    const cards = g.MergedCards;
    if (g.PickedCard) g.ReleaseCard();
    cards.forEach((c, i) => {
      if (!c.isCorrect()) {
        if (c.currentPlant !== codes[i]) c.setPlant(codes[i]);
        c.setSign(1);
      }
    });
    if (
      !g.judgeFullEvery() ||
      cards.some((c, i) => c.currentPlant !== codes[i])
    )
      throw Error(words(g).submit);
    g.confirmButton.interactable = true;
    return g.confirm();
  }
  function click(g, direct) {
    const state = buttons.get(g);
    if (!live || !state || g.paused || g.door.active) return;
    if (state.running) {
      state.running = false;
      return;
    }
    if (g.confirming || state.wait) return;
    if (direct) {
      Promise.resolve(submit(g, g.CodePlants)).catch(report);
      return;
    }
    state.q = null;
    state.plan = planner(g);
    state.running = true;
  }
  function report(e) {
    console.error("[AutoDecode]", e);
  }
  function update(g, s) {
    const visible =
      g.node.activeInHierarchy && !g.paused && !g.door.active && !g.confirming;
    s.nodes[0].active = visible && !s.running;
    s.nodes[1].active =
      visible ||
      (s.running && g.node.activeInHierarchy && !g.paused && !g.door.active);
    captions(g, s);
    if (!visible || !s.running || s.wait) return;
    if (g.MergedCards.every((c) => c.isCorrect())) {
      s.running = false;
      return;
    }
    try {
      if (s.q) {
        s.plan.observe(s.q, g.MergedCards);
        s.q = null;
      }
      const q = s.plan.next();
      s.wait = true;
      const task = submit(g, s.plan.targets(q));
      s.q = q;
      Promise.resolve(task)
        .catch((e) => {
          s.running = false;
          report(e);
        })
        .finally(() => {
          s.wait = false;
        });
    } catch (e) {
      s.running = false;
      s.wait = false;
      report(e);
    }
  }
  function clearUI(s) {
    for (const n of s.nodes) if (n.isValid) n.destroy();
    s.nodes = [];
    s.label = s.direct = s.language = null;
  }
  function destroy(g) {
    const s = buttons.get(g);
    buttons.delete(g);
    if (s) clearUI(s);
  }
  function mount(g, state, direct) {
    const Node = g.confirmButton.node.constructor;
    let root = g.confirmButton.node.parent;
    while (root.parent && !root.getComponent("cc.Canvas")) root = root.parent;
    if (!root.getComponent("cc.Canvas")) root = g.node;
    const area = root.getComponent("cc.UITransform");
    if (!area || !(area.width > 0 && area.height > 0))
      throw Error("Canvas not ready");
    const button = new Node("AutoDecodeButton");
    state.nodes.push(button);
    button.layer = root.layer;
    button.parent = root;
    const scale = Math.min(1.3, Math.max(0.65, area.width / 1400));
    button.setPosition(
      (0.5 - area.anchorX) * area.width + (direct ? -90 : 90) * scale,
      (1 - area.anchorY) * area.height - 38 * scale,
      0,
    );
    button.setScale(scale, scale, 1);
    button.addComponent("cc.UITransform").setContentSize(164, 52);
    const pen = button.addComponent("cc.Graphics");
    const Color = g.confirmLabel.color.constructor;
    pen.fillColor = new Color(22, 88, 65, 255);
    pen.strokeColor = new Color(255, 221, 125, 255);
    pen.lineWidth = 3;
    pen.roundRect(-80, -24, 160, 48, 14);
    pen.fill();
    pen.roundRect(-80, -24, 160, 48, 14);
    pen.stroke();
    const caption = new Node("Caption");
    caption.layer = button.layer;
    caption.parent = button;
    const label = caption.addComponent(g.confirmLabel.constructor);
    label.fontSize = 26;
    label.lineHeight = 34;
    label.isBold = true;
    if (direct) state.direct = label;
    else state.label = label;
    const control = button.addComponent("cc.Button");
    button.on("click", () => {
      try {
        click(g, direct);
      } catch (err) {
        console.error("[AutoDecode]", err);
      }
    });
    return control.node;
  }

  function after(methodName, action) {
    ctx.unsafe.hooks.wrapMethod({
      className: "ArcadeDecodingPlants",
      methodName,
      handler({ thisArg: g, callNext }) {
        const result = callNext();
        if (live) {
          try {
            action(g);
          } catch (err) {
            console.error("[AutoDecode]", err);
          }
        }
        return result;
      },
    });
  }
  after("specialArcadeUpdate", (g) => {
    let s = buttons.get(g);
    if (!s) {
      languages.set(g, ctx.localization);
      s = { nodes: [], retry: 0 };
      buttons.set(g, s);
    }
    if (
      s.nodes.length !== 2 ||
      s.nodes.some((n) => !n.isValid || !n.parent) ||
      !s.label || !s.direct ||
      s.label.isValid === false || s.direct.isValid === false
    ) {
      if (s.retry > 0) {
        s.retry--;
        return;
      }
      clearUI(s);
      if (!g.confirmButton?.node?.parent || !g.confirmLabel?.color) return;
      try {
        mount(g, s, true);
        mount(g, s, false);
        s.warned = false;
      } catch (err) {
        clearUI(s);
        s.retry = 12;
        if (!s.warned) {
          report(err);
          s.warned = true;
        }
        return;
      }
    }
    update(g, s);
  });
  after("specialArcadeOnDestroy", destroy);
}
