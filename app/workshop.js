// The "Your turn" card of a project chapter: the task, a place to check a Workbench file, a paper version, a task for each
// role, and one good answer. The file is read here in the page. Nothing from it is stored or sent.
import { checkWork } from "./engine/index.js";

export function createWorkshop({ el, T, tabs, url, roles, state }) {
  const results = new Map();   // lesson id -> what the last file said, for this visit
  const address = (w, load) => url ? `${url}?tab=${encodeURIComponent(w.tab)}${load ? `&starterPack=${encodeURIComponent(w.load)}` : ""}` : null;

  function report(l, box) {
    const r = results.get(l.id);
    if (!r) return box.replaceChildren();
    if (r.error) return box.replaceChildren(el("p", { class: "wrong" }, r.error));
    const good = r.rows.filter(x => x.ok).length;
    box.replaceChildren(el("p", { class: r.done ? "right verdict" : "verdict" }, r.done ? "All of it is there!" : `${good} of ${r.rows.length} are there.`),
      el("ul", { class: "work-rows" }, r.rows.map(x => el("li", { class: x.ok ? "ok" : "todo" }, el("strong", {}, x.ok ? "Yes: " : "To do: "), x.text))),
      el("p", { class: "muted" }, "This checks facts, like a parent or a number. It can't tell if your words are good. Compare them with the answer below, or ask a teammate."));
  }

  function card(l) {
    const w = l.work, box = el("div", { class: "work-result", role: "status" }), mine = w.roles?.find(r => r.role === state().role), others = (w.roles ?? []).filter(r => r !== mine);
    const title = id => roles.find(r => r.id === id)?.title ?? id;
    report(l, box);
    const pick = el("input", { type: "file", accept: ".json,application/json", class: "work-file", "aria-label": "Your file from the Workbench", onchange: async e => {
      const f = e.target.files[0]; if (!f) return;
      results.set(l.id, checkWork(await f.text(), w.check)); report(l, box); e.target.value = "";
    } });
    return [el("h3", {}, "Your turn"),
      w.load ? el("p", { class: "work-save" }, el("strong", {}, "Is your own work in the Workbench? Save it first. "), "This project takes its place. The Workbench asks you, and \"Save a file, then load\" is the safe answer.") : null,
      w.tab ? el("p", { class: "muted" }, "In the SE Workbench: ", w.load ? "press Load Starter Pack, choose \"Pump Test Stand: start here\", and open " : "open ", el("strong", {}, tabs[w.tab] ?? w.tab), ".", url ? [" ", el("a", { href: address(w, !!w.load), target: "_blank", rel: "noopener" }, "Open it now")] : null) : null,
      el("ol", {}, w.task.map(t => el("li", {}, T(t)))),
      w.check ? el("div", { class: "work-check" }, el("h4", {}, "Check my work"), el("p", {}, "In the Workbench, press Export JSON. Then choose that file here. It is also your saved copy, so keep it."), pick, el("p", { class: "muted" }, "The file stays on your computer."), box) : null,
      mine ? el("div", { class: "work-role" }, el("h4", {}, `For you: ${title(mine.role)}`), el("p", {}, T(mine.task))) : null,
      others.length ? el("details", {}, el("summary", {}, mine ? "Tasks for the other roles" : "A task for each role"), el("ul", {}, others.map(r => el("li", {}, el("strong", {}, title(r.role) + ": "), T(r.task))))) : null,
      w.paper ? el("details", {}, el("summary", {}, "No Workbench? Do it on paper"), el("p", {}, T(w.paper))) : null,
      el("details", {}, el("summary", {}, "See one good answer"), el("p", { class: "muted" }, "Try it first. Yours can be different, and still be right."), el("ul", {}, w.answer.map(t => el("li", {}, T(t))))),
    ];
  }
  return { card };
}
