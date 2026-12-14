import { readFileSync } from "node:fs";
import { makeProblem } from "../js/problems.js";

const data = JSON.parse(readFileSync(new URL("../data/standards.json", import.meta.url), "utf8"));
const playable = data.levels.filter((level) => level.playable);

function fail(level, seed, message, problem) {
  const scene = problem ? JSON.stringify(problem.scene) : "";
  throw new Error(`${level.code} seed=${seed} ${message}\n${scene}`);
}

function audit(level, problem) {
  const scene = problem.scene;
  const engine = level.activity.engine;
  const answer = problem.answer;

  if (engine === "count" || (engine === "howMany" && scene.type === "objects")) {
    if (scene.count !== answer) fail(level, "", "object count", problem);
    if (scene.count > (level.activity.max || 20)) fail(level, "", "over max", problem);
  }
  if (engine === "howMany" && problem.response.type === "countOut") {
    if (answer > 10) fail(level, "", "count-out too big", problem);
  }
  if (engine === "oneMore" && scene.before + 1 !== answer) fail(level, "", "one more", problem);
  if (engine === "sequence") {
    const step = scene.step;
    const values = scene.values;
    if (values[1] - values[0] !== step || values[2] - values[1] !== step) fail(level, "", "sequence step", problem);
    if (answer - values[2] !== step) fail(level, "", "sequence next", problem);
    if (answer > (level.activity.hi || 100) || values[0] < (level.activity.lo || 0)) {
      if (!(level.activity.modes || []).includes("tens") || answer > 100) {
        if (answer > (level.activity.hi || 100)) fail(level, "", "sequence range " + answer, problem);
      }
    }
  }
  if (engine === "sameCount") {
    const same = scene.left === scene.right;
    if ((answer === "same") !== same) fail(level, "", "same count", problem);
  }
  if (engine === "compareGroups" || (engine === "compareNumbers" && !level.activity.symbols && scene.type === "numerals") || (engine === "length" && level.activity.mode === "compare2")) {
    let left;
    let right;
    if (scene.type === "twoGroups") {
      left = scene.left;
      right = scene.right;
    } else if (scene.type === "numerals") {
      left = scene.a;
      right = scene.b;
    } else {
      left = scene.bars[0].length;
      right = scene.bars[1].length;
    }
    const expect = left > right ? "left" : right > left ? "right" : "same";
    if (answer !== expect) fail(level, "", "compare " + expect, problem);
  }
  if (engine === "compareNumbers" && level.activity.symbols) {
    const expect = scene.a > scene.b ? ">" : scene.a < scene.b ? "<" : "=";
    if (answer !== expect) fail(level, "", "symbol", problem);
  }
  if (engine === "numeral") {
    if (scene.type === "objects" && scene.count !== answer) fail(level, "", "numeral objects", problem);
    if (scene.type === "tenframe" && 10 + scene.extra !== answer) fail(level, "", "numeral teen", problem);
  }
  if (engine === "teen" || (scene.type === "tenframe" && scene.ask)) {
    if (scene.ask === "number" && scene.filled + scene.extra !== answer && engine === "teen") fail(level, "", "teen number", problem);
    if (scene.ask === "ones" && scene.extra !== answer) fail(level, "", "teen ones", problem);
    if (scene.ask === "more" && 10 - scene.filled !== answer) fail(level, "", "make ten", problem);
  }
  if (engine === "story" || scene.type === "lengthStory") {
    const parts = scene.parts;
    const op = scene.op;
    let expect;
    if (op === "add" || op === "three" || op === "four") expect = parts.reduce((s, n) => s + n, 0);
    else if (op === "sub") expect = parts[0] - parts[1];
    else if (op === "compare") expect = parts[0] - parts[1];
    else if (op === "twoStep") expect = parts[0] + parts[1] - parts[2];
    if (expect !== answer) fail(level, "", "story " + op + " expected " + expect, problem);
    if (answer < 0) fail(level, "", "negative", problem);
  }
  if (engine === "decompose") {
    const [x, y] = String(answer).split("+").map(Number);
    if (x + y !== scene.total) fail(level, "", "decompose", problem);
  }
  if (engine === "equation" && scene.type === "equation") {
    const expect = scene.op === "+" ? scene.a + scene.b : scene.a - scene.b;
    if (expect !== answer) fail(level, "", "fluency", problem);
    if (level.activity.max === 5 && (scene.a > 5 || scene.b > 5 || answer > 5)) fail(level, "", "within 5", problem);
    if (level.activity.max === 20 && scene.op === "+" && (scene.a > 9 || scene.b > 9)) fail(level, "", "one digit", problem);
  }
  if (engine === "equation" && scene.type === "twoEquations") {
    const same = scene.left.a + scene.left.b === scene.right.a + scene.right.b;
    if ((answer === "yes") !== same) fail(level, "", "commutative", problem);
  }
  if (engine === "equation" && scene.type === "makeTen") {
    if (scene.filled + scene.extra !== answer) fail(level, "", "make ten strategy", problem);
  }
  if (engine === "equation" && scene.type === "truth") {
    if ((answer === "true") !== scene.truth) fail(level, "", "truth flag", problem);
  }
  if (engine === "numberLine" && scene.start + scene.jump !== answer) fail(level, "", "jump", problem);
  if (engine === "length" && scene.type === "ruler" && scene.end - scene.start !== answer) fail(level, "", "ruler", problem);
  if (engine === "length" && scene.type === "units" && scene.count !== answer) fail(level, "", "units", problem);
  if (engine === "length" && level.activity.mode === "order3") {
    const byId = Object.fromEntries(scene.bars.map((bar) => [bar.id, bar.length]));
    const lengths = answer.map((id) => byId[id]);
    for (let i = 1; i < lengths.length; i++) {
      if (lengths[i] <= lengths[i - 1]) fail(level, "", "order", problem);
    }
  }
  if (engine === "length" && level.activity.mode === "difference") {
    const lens = scene.bars.map((bar) => bar.length);
    if (Math.abs(lens[0] - lens[1]) !== answer) fail(level, "", "difference", problem);
  }
  if (engine === "place" && scene.type === "place") {
    const n = scene.hundreds * 100 + scene.tens * 10 + scene.ones;
    if (level.activity.mode === "blocks" || level.activity.mode === "teens" || level.activity.mode === "tens" || level.activity.mode === "hundreds") {
      if (n !== answer) fail(level, "", "place value " + n, problem);
    }
  }
  if (engine === "place" && scene.type === "placeAdd") {
    const expect = scene.op === "+" ? scene.a + scene.b : scene.a - scene.b;
    if (expect !== answer || answer < 0) fail(level, "", "place op", problem);
  }
  if (engine === "place" && scene.type === "tenMore") {
    const expect = scene.more ? scene.n + scene.step : scene.n - scene.step;
    if (expect !== answer) fail(level, "", "ten more", problem);
  }
  if (engine === "clock" && scene.day == null) {
    const label = scene.hour + ":" + (scene.minute === 0 ? "00" : "30");
    if (label !== answer) fail(level, "", "clock", problem);
  }
  if (engine === "clock" && scene.day) {
    const label = `${scene.hour}:${String(scene.minute).padStart(2, "0")}|${scene.day}`;
    if (label !== answer) fail(level, "", "clock day", problem);
  }
  if (engine === "coins") {
    const sum = scene.coins.reduce((s, coin) => s + coin.cents, 0);
    if (sum !== answer) fail(level, "", "coins", problem);
  }
  if (engine === "oddEven") {
    const expect = scene.count % 2 === 0 ? "even" : "odd";
    if (expect !== answer) fail(level, "", "parity", problem);
  }
  if (engine === "array" && typeof answer === "number" && scene.rows * scene.cols !== answer) fail(level, "", "array total", problem);
  if (engine === "shape" && scene.type === "tile" && scene.rows * scene.cols !== answer) fail(level, "", "tile", problem);
  if (engine === "attribute" && answer !== scene.measuring) fail(level, "", "attribute", problem);
  if (engine === "position" && answer !== scene.relation) fail(level, "", "position", problem);
  if (scene.type === "why") {
    const ones = scene.n % 10;
    const addOnes = scene.add < 10 ? scene.add : 0;
    if (answer === "tens" && scene.add % 10 !== 0) fail(level, "", "why tens", problem);
    if (answer === "ones" && (scene.add >= 10 || ones + scene.add >= 10)) fail(level, "", "why ones", problem);
    if (answer === "yes" && ones + addOnes < 10) fail(level, "", "why yes", problem);
    if (answer === "no" && ones + addOnes >= 10) fail(level, "", "why no", problem);
  }
}

let count = 0;
for (const level of playable) {
  for (let n = 0; n < 24; n++) {
    const seed = `${level.code}:${n}`;
    let problem;
    try {
      problem = makeProblem(level, seed);
      audit(level, problem);
    } catch (error) {
      console.error(error.stack || error.message);
      if (problem) console.error(JSON.stringify({ answer: problem.answer, scene: problem.scene, prompt: problem.prompt }, null, 2));
      process.exit(1);
    }
    count++;
  }
}

const engines = new Set(playable.map((level) => level.activity.engine));
console.log(`ok ${count} problems across ${playable.length} levels, engines: ${[...engines].sort().join(", ")}`);
