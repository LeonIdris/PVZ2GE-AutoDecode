import assert from "node:assert/strict";
import fs from "node:fs";
const code = fs.readFileSync("mod/scripts/main.js", "utf8");
const { setup } = await import(
  "data:text/javascript," + encodeURIComponent(code)
);
let labels = [];
let nodes = [];
let hooks = {},
  dispose,
  n = 0,
  b;
class Node {
  constructor(name) {
    this.isValid = true;
    if (name === "AutoDecodeButton") nodes.push(this);
  }
  getComponent() {
    return { width: 1600, height: 900, anchorX: 0.5, anchorY: 0.5 };
  }
  addComponent(k) {
    if (k === Object) {
      let label = {};
      labels.push(label);
      return label;
    }
    return {
      node: this,
      setContentSize() {},
      roundRect() {},
      fill() {},
      stroke() {},
    };
  }
  setPosition() {}
  setScale() {}
  on(k, f) {
    this[k] = f;
  }
  destroy() {
    this.isValid = false;
  }
}
let lang;
setup({
  localization: { getCurrentLanguage: () => lang },
  events: { onDispose: (f) => (dispose = f) },
  unsafe: { hooks: { wrapMethod: (h) => (hooks[h.methodName] = h.handler) } },
});

// A failed second mount must not leave an orphan or block future updates.
{
  const g = {
    node: { activeInHierarchy: true },
    confirmButton: { node: Object.assign(new Node(), { parent: new Node() }) },
    confirmLabel: { color: {} },
    door: { active: false },
  };
  const tick = () => hooks.specialArcadeUpdate({ thisArg: g, callNext() {} });
  const live = () => nodes.filter((n) => n.isValid);
  const original = Node.prototype.addComponent;
  const log = console.error;
  const failure = new Error("simulated mount failure");
  let reported;
  try {
    console.error = (_, err) => { reported = err; };
    Node.prototype.addComponent = function (key) {
      if (key === "cc.Graphics" && nodes.length === 2) throw failure;
      return original.call(this, key);
    };
    tick();
  } finally {
    Node.prototype.addComponent = original;
    console.error = log;
  }
  assert.equal(reported, failure);
  assert.equal(live().length, 0);
  for (let i = 0; i < 20; i++) tick();
  assert.equal(live().length, 2);
  live()[0].destroy();
  tick();
  assert.equal(live().length, 2);
  assert.ok(live().every((n) => n.active && typeof n.click === "function"));
  hooks.specialArcadeOnDestroy({ thisArg: g, callNext() {} });
  assert.equal(live().length, 0);
  nodes = [];
  labels = [];
}

for (const [base, size, count] of [
  [3, 3, 20],
  [5, 4, 40],
  [10, 10, 15],
  [10, 1, 5],
]) {
  let steps = [];
  for (let r = 0; r <= count; r++) {
    nodes = [];
    const pool = [],
      bases = Array.from({ length: base }, (_, i) => i);
    for (let i of bases)
      for (let j of bases)
        if (i <= j)
          pool.push({
            Target: "p" + pool.length,
            PlantA: i,
            PlantB: j,
            judgeHalf(b) {
              return [i, j].some((x) => x === b.PlantA || x === b.PlantB);
            },
          });
    const ans = pool
      .slice()
      .sort(() => Math.random() - 0.5)
      .slice(0, size);
    const cards = ans.map((x, i) => ({
      isCorrect() {
        return this.currentSign === 4;
      },
      setPlant(x) {
        this.currentPlant = x;
      },
      setSign(s) {
        this.currentSign = s;
      },
    }));
    if (r % 3 === 1 && size > 1) {
      cards[0].setPlant(ans[0].Target);
      cards[0].setSign(4);
    }
    let turns = 0,
      reads = 0;
    const g = {
      node: { activeInHierarchy: true },
      confirmButton: {
        node: Object.assign(new Node(), { parent: new Node() }),
      },
      confirmLabel: { color: {} },
      door: { active: false },
      BasePlants: bases,
      MergeFeatures: pool,
      MergedCards: cards,
      get CodePlants() {
        reads++;
        return ans.map((x) => x.Target);
      },
      judgeFullEvery: () => true,
      confirm() {
        turns++;
        cards.forEach((c, i) => {
          const p = pool.find((x) => x.Target === c.currentPlant);
          c.setSign(
            p === ans[i]
              ? 4
              : ans.includes(p)
                ? 3
                : ans[i].judgeHalf(p)
                  ? 5
                  : 2,
          );
        });
      },
    };
    const tick = () =>
      hooks.specialArcadeUpdate({ thisArg: g, callNext: () => 42 });
    lang = 1;
    g.confirmLabel.string = "确认";
    tick();
    const pair = () => labels.slice(-2).map((l) => l.string);
    assert.deepEqual(pair(), ["直接破解", "自动推理"]);
    lang = 0;
    g.confirmLabel.string = "Confirm";
    tick();
    assert.deepEqual(pair(), ["Reveal & Win", "Auto Solve"]);
    lang = 2;
    tick();
    assert.deepEqual(pair(), ["Revelar", "Deducir"]);
    assert.equal(turns, 0);
    assert.equal(nodes.length, 2);
    nodes[r ? 1 : 0].click();
    for (let i = 0; i < 65 && !cards.every((c) => c.isCorrect()); i++) {
      tick();
      if (i === 0) assert.equal(pair()[1], "Detener");
      await new Promise((res) => setImmediate(res));
    }
    assert.ok(cards.every((c) => c.isCorrect()));
    assert.equal(reads, r ? 0 : 1);
    if (!r) assert.equal(turns, 1);
    else steps.push(turns);
    hooks.specialArcadeOnDestroy({ thisArg: g, callNext() {} });
    assert.ok(nodes.every((n) => !n.isValid));
  }
  console.log(
    base,
    size,
    count,
    steps.reduce((a, b) => a + b) / count,
    Math.max(...steps),
  );
}
dispose();
