import { getStandards, nextUp, playableLevels } from "./standards.js";
import { loadProgress, clearProgress, isDone } from "./progress.js";
import { renderHabitat, scenicMarkup, doneCount } from "./habitat.js";
import { loadLessons } from "./teach.js";

const page = document.body.dataset.page;

function fail(message) {
  const el = document.querySelector("#app") || document.querySelector("main");
  if (el) el.insertAdjacentHTML("beforeend", `<p class="lede warn">${message}</p>`);
}

async function boot() {
  let data;
  let state;
  try {
    data = await getStandards();
    state = loadProgress();
  } catch {
    fail("The levels did not load. Open this site from a local server, not as a loose file.");
    return;
  }
  const lessons = page === "levels" ? await loadLessons().catch(() => ({})) : {};
  if (page === "home") renderHome(data, state);
  if (page === "levels") renderLevels(data, state, lessons);
  if (page === "habitat") renderHabitatPage(data, state);
  if (page === "about") renderAbout(data);
}

function renderHome(data, state) {
  const levels = playableLevels(data);
  const count = doneCount(levels, state);
  const next = nextUp(data, state);
  const link = document.querySelector("#start-link");
  if (link && next && count > 0) {
    link.href = `play.html?code=${encodeURIComponent(next.code)}`;
    link.textContent = "Keep building";
  }
  const preview = document.querySelector("#habitat-preview");
  if (preview) {
    preview.innerHTML = `
      ${scenicMarkup(count, levels.length)}
      <p class="habitat-count"><strong>${count}</strong> of ${levels.length} pieces</p>
      <a class="pill" href="habitat.html">Open the habitat</a>`;
  }
  const cards = document.querySelector("#grade-cards");
  if (cards) {
    const covers = ["covers/m1.jpg", "covers/m2.jpg", "covers/m3.jpg", "covers/m4.jpg", "covers/m5.jpg", "covers/m6.jpg"];
    cards.innerHTML = gradesIn(levels)
      .map((grade, index) => {
        const mine = levels.filter((level) => level.grade === grade.grade);
        const got = mine.filter((level) => isDone(state, level.code)).length;
        return `<a class="grade-card" style="background-image:url('${covers[index % covers.length]}')" href="levels.html#${grade.id}"><strong>${grade.label}</strong><span>${got} of ${mine.length}</span></a>`;
      })
      .join("");
  }
}

function renderLevels(data, state, lessons) {
  const levels = playableLevels(data);
  const next = nextUp(data, state);
  const root = document.querySelector("#level-root");
  const grades = gradesIn(levels);
  const banner = next
    ? `<a class="next-banner" href="play.html?code=${encodeURIComponent(next.code)}"><span>Next</span><strong>${next.title}</strong><em>${next.code}</em></a>`
    : `<p class="next-banner done-banner">Every piece is up.</p>`;
  const tabs = grades
    .map((grade) => {
      const mine = levels.filter((level) => level.grade === grade.grade);
      const got = mine.filter((level) => isDone(state, level.code)).length;
      return `<button type="button" class="tab" data-grade="${grade.id}" aria-pressed="false">${grade.label}<small>${got}/${mine.length}</small></button>`;
    })
    .join("");
  const panels = grades
    .map((grade) => {
      const mine = levels.filter((level) => level.grade === grade.grade);
      const domains = [];
      mine.forEach((level) => {
        let domain = domains.find((item) => item.name === level.domain);
        if (!domain) {
          domain = { name: level.domain, levels: [] };
          domains.push(domain);
        }
        domain.levels.push(level);
      });
      return `<section class="grade-panel" data-grade="${grade.id}" hidden>
        ${domains
          .map((domain) => {
            const got = domain.levels.filter((level) => isDone(state, level.code)).length;
            return `<h2>${domain.name} <small>${got} of ${domain.levels.length}</small></h2>
            <div class="level-list">
              ${domain.levels
                .map((level) => {
                  const done = isDone(state, level.code);
                  const up = next && next.code === level.code;
                  const teach = lessons[level.code] ? `<span class="teach-flag">Teach</span>` : "";
                  return `<a class="level ${done ? "done" : ""} ${up ? "up-next" : ""}" href="play.html?code=${encodeURIComponent(level.code)}">
                    <span class="level-title">${level.title}</span>
                    <span class="level-meta"><span class="code">${level.code}</span><span>${level.piece}</span>${teach}</span>
                    ${done ? `<span class="tick" aria-label="Built">Built</span>` : ""}
                  </a>`;
                })
                .join("")}
            </div>`;
          })
          .join("")}
      </section>`;
    })
    .join("");
  root.innerHTML = `
    ${banner}
    <div class="tabs" role="tablist">${tabs}</div>
    ${panels}`;
  const buttons = [...root.querySelectorAll(".tab")];
  const show = (id) => {
    buttons.forEach((button) => {
      const on = button.dataset.grade === id;
      button.setAttribute("aria-pressed", on ? "true" : "false");
    });
    root.querySelectorAll(".grade-panel").forEach((panel) => {
      panel.hidden = panel.dataset.grade !== id;
    });
    history.replaceState(null, "", `#${id}`);
  };
  buttons.forEach((button) => button.addEventListener("click", () => show(button.dataset.grade)));
  const hash = location.hash.replace("#", "");
  const ids = grades.map((grade) => grade.id);
  const fromNext = next ? (next.grade === 0 ? "k" : String(next.grade)) : ids[0];
  show(ids.includes(hash) ? hash : fromNext);
}

function gradesIn(levels) {
  const grades = [];
  for (const level of levels) {
    if (grades.some((grade) => grade.grade === level.grade)) continue;
    grades.push({
      grade: level.grade,
      label: level.gradeLabel,
      id: level.grade === 0 ? "k" : String(level.grade),
    });
  }
  return grades;
}

function renderHabitatPage(data, state) {
  const root = document.querySelector("#habitat-root");
  renderHabitat(root, data.levels, state);
  const count = doneCount(playableLevels(data), state);
  const someday = document.querySelector("#someday");
  if (someday) {
    const total = playableLevels(data).length;
    someday.classList.toggle("earned", count >= total);
    someday.querySelector("figcaption").textContent = count >= total ? "The glass forest. Earned." : "Someday. A forest under glass.";
  }
  const clear = document.querySelector("#clear");
  if (clear) {
    clear.addEventListener("click", () => {
      if (!window.confirm("Clear every built piece on this device?")) return;
      const fresh = clearProgress();
      renderHabitat(root, data.levels, fresh);
      someday.classList.remove("earned");
      someday.querySelector("figcaption").textContent = "Someday. A forest under glass.";
    });
  }
}

function renderAbout(data) {
  const playable = data.levels.filter((level) => level.playable).length;
  const slot = document.querySelector("#counts");
  if (slot) slot.textContent = `${playable} levels, kindergarten and 1st grade. Each one is a Common Core standard.`;
}

boot();
