const fs = require("fs");
const path = require("path");
const { fetchReclaimData } = require("../providers/reclaim");

async function main() {
  const data = await fetchReclaimData({ includeRaw: true });

  if (!data.configured) {
    console.error("Missing apiKey in reclaim-config.json");
    process.exit(1);
  }

  console.log(`Tasks: ${data.tasks.length}`);
  console.log(`Smart Habits: ${data.habits.length}`);
  console.log(`Calendar events: ${data.events.length}`);

  console.log(`\n== Task order used by DailyView (taskOrder: "${(data.debug || {}).taskOrder}") ==`);
  console.table(data.tasks.slice(0, 15).map(t => ({
    rank: t.rank, next: t.nextStartMs ? new Date(t.nextStartMs).toLocaleString() : "", title: t.title.slice(0, 32), priority: t.priority,
    due: t.dueMs ? new Date(t.dueMs).toLocaleDateString() : "", index: t.index, sortKey: t.sortKey,
    status: t.status, onDeck: t.onDeck, active: t.active
  })));
  console.log("Tip: start a task (or mark one Up Next) in Reclaim, run this again, and check that its status / onDeck / active values change.");

  const debug = data.debug || {};
  console.log("\n== Connected calendars ==");
  console.table(debug.calendars || []);

  console.log("\n== Event queries ==");
  (debug.attempts || []).forEach(a => {
    console.log(a.error
      ? `FAILED  ${a.query}\n        ${a.error}`
      : `ok      returned ${a.returned}, new ${a.added}  ${a.query}`);
  });

  const byKind = {};
  data.events.forEach(e => {
    const key = `${e.kind}${e.allDay ? " (all day)" : ""}`;
    byKind[key] = (byKind[key] || 0) + 1;
  });
  console.log("\n== Events by kind ==");
  console.log(byKind);

  const byCalendar = {};
  data.events.forEach(e => { byCalendar[e.calendarId] = (byCalendar[e.calendarId] || 0) + 1; });
  console.log("\n== Events by calendar ID ==");
  console.log(byCalendar);

  const out = path.join(__dirname, "..", "reclaim-debug.json");
  fs.writeFileSync(out, JSON.stringify({ debug, events: data.events.slice(0, 60) }, null, 2));
  console.log(`\nWrote ${out} (if anything looks wrong, paste its contents back).`);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
