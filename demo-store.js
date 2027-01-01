import { demo, iso } from "./data.js";
import { randomUUID } from "node:crypto";

export function demoStore(db, run, transaction) {
  const read = db.prepare("select value from settings where id='sample'");
  function seed() {
    const a = demo(iso(new Date()));
    const sample = { ...a, generation: randomUUID() };
    run("insert into settings values ('sample',?)", JSON.stringify(sample));
    for (const [date, text] of Object.entries(a.notes))
      run(
        "insert into notes values (?,?)",
        "demo:" + date,
        JSON.stringify({ text }),
      );
    for (const [i, t] of a.trades.entries()) {
      if (i % 3 === 1) continue;
      const strategy = ["Range retest", "Trend pullback", "Opening break"][
        Math.floor(i / 3) % 3
      ];
      const text =
        t.note ||
        (t.pnl > 0
          ? "Waited for confirmation and scaled out at the target."
          : "Respected the stop. Review the entry timing.");
      run(
        "insert into notes values (?,?)",
        t.id,
        JSON.stringify({
          text,
          strategy,
          emotion: i % 5 ? "Focused" : "Impatient",
          rating: t.pnl > 0 ? "4" : "3",
          reviewed: true,
        }),
      );
    }
  }
  transaction(() => {
    if (!read.get()) seed();
  });
  return {
    load: () => JSON.parse(read.get().value),
    check(generation) {
      if (generation !== this.load().generation)
        throw Error("Demo reset. Reload before saving.");
    },
    reset(generation) {
      transaction(() => {
        this.check(generation);
        db.exec("delete from photos; delete from notes; delete from settings;");
        seed();
      });
    },
  };
}
