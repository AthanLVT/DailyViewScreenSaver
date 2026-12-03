const fs = require("fs");
const path = require("path");

const BASE_URL = "https://api.app.reclaim.ai";
const CONFIG_PATH = path.join(__dirname, "..", "reclaim-config.json");

function loadReclaimConfig() {
  // The key saved in DailyView's Settings window wins.
  let savedKey = "";
  try {
    savedKey = require("../settings-store").load().reclaimApiKey || "";
  } catch (err) {
    // Running outside the app: only the old reclaim-config.json applies.
  }

  try {
    let raw = {};
    if (fs.existsSync(CONFIG_PATH)) {
      raw = JSON.parse(fs.readFileSync(CONFIG_PATH, "utf8"));
    }
    const fileKey = typeof raw.apiKey === "string" ? raw.apiKey.trim() : "";
    return {
      // An existing reclaim-config.json still works when Settings has no key.
      apiKey: savedKey || fileKey,
      // How to order tasks: "schedule" (default: the order Reclaim plans work),
      // "index", "sortKey" or "priority"
      taskOrder: ["schedule", "index", "sortKey", "priority"].includes(raw.taskOrder) ? raw.taskOrder : "schedule"
    };
  } catch (err) {
    console.warn("Could not read reclaim-config.json:", err.message);
    return { apiKey: savedKey, taskOrder: "schedule" };
  }
}

async function reclaimRequest(endpoint, apiKey, options = {}) {
  const res = await fetch(`${BASE_URL}${endpoint}`, {
    method: options.method || "GET",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      Accept: "application/json"
    },
    body: options.body ? JSON.stringify(options.body) : undefined
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`Reclaim ${endpoint} failed (${res.status}): ${body.slice(0, 200)}`);
  }

  return res.json().catch(() => ({ ok: true }));
}

function parseDueMs(item) {
  const raw = item.due || item.dueDate || item.dueAt;
  if (!raw) return null;
  const ms = new Date(raw).getTime();
  return Number.isFinite(ms) ? ms : null;
}

function normalizeTask(raw) {
  const chunkMinutes = 15;
  const requiredChunks = Number(raw.timeChunksRequired ?? raw.estimatedChunks ?? 0);
  const spentChunks = Number(raw.timeChunksSpent ?? raw.spentChunks ?? 0);

  const estimatedMinutes = Number.isFinite(raw.estimatedMinutes)
    ? raw.estimatedMinutes
    : Math.max(0, requiredChunks * chunkMinutes);

  const workedMinutes = Number.isFinite(raw.workedMinutes)
    ? raw.workedMinutes
    : Math.max(0, spentChunks * chunkMinutes);

  return {
    id: raw.id,
    title: raw.title || "Untitled Task",
    dueMs: parseDueMs(raw),
    dueAt: parseDueMs(raw),
    estimatedMinutes,
    workedMinutes,
    status: raw.status || "NEW",
    priority: raw.priority || "P4",
    index: Number(raw.index ?? 0),
    sortKey: Number(raw.sortKey ?? 0),
    onDeck: Boolean(raw.onDeck),
    // True while the task is started in Reclaim (the Start button).
    active: raw.status === "IN_PROGRESS",
    completed: raw.status === "COMPLETE" || Boolean(raw.completed)
  };
}

function normalizeSmartHabit(raw) {
  const series = raw.activeSeries || (Array.isArray(raw.series) ? raw.series[0] : null) || {};
  const title =
    series.title ||
    raw.title ||
    raw.name ||
    `Habit #${raw.lineageId ?? raw.id ?? ""}`.trim();

  const durationMinutes = Number(
    series.duration ??
    series.minChunkSize ??
    (series.timeChunksRequired ? series.timeChunksRequired * 15 : 30)
  );

  const status = raw.status || series.status || "ACTIVE";

  return {
    id: raw.lineageId ?? raw.id,
    title,
    detail: `${durationMinutes}m · ${status.toLowerCase()}`,
    durationMinutes: Number.isFinite(durationMinutes) && durationMinutes > 0 ? durationMinutes : 30,
    status,
    completed: Boolean(raw.completedToday || series.completedToday),
    recurrenceType: raw.recurrenceType || series.recurrenceType || "DAILY"
  };
}

// ---------------------------------------------------------------------
// EVENTS
// ---------------------------------------------------------------------

const CALENDAR_COLORS = ["#315f91", "#8b5c9e", "#2f7d6b", "#b5527a", "#64748b"];
const MANAGED_COLOR = "#8b95a3"; // never green: green is reserved for Up Next

// Google Calendar's palette, which Reclaim uses for event colors.
const GOOGLE_COLOR_NAMES = {
  LAVENDER: "#7986cb", SAGE: "#33b679", GRAPE: "#8e24aa", FLAMINGO: "#e67c73",
  BANANA: "#f6bf26", TANGERINE: "#f4511e", PEACOCK: "#039be5", GRAPHITE: "#616161",
  BLUEBERRY: "#3f51b5", BASIL: "#0b8043", TOMATO: "#d50000"
};
const GOOGLE_COLOR_IDS = [
  null, "LAVENDER", "SAGE", "GRAPE", "FLAMINGO", "BANANA", "TANGERINE",
  "PEACOCK", "GRAPHITE", "BLUEBERRY", "BASIL", "TOMATO"
];

function parseColor(value) {
  if (value == null) return null;
  if (typeof value === "object") {
    return parseColor(value.background ?? value.backgroundColor ?? value.hex ?? value.name ?? null);
  }
  const text = String(value).trim();
  if (/^#[0-9a-f]{6}$/i.test(text)) return text;
  if (/^\d{1,2}$/.test(text) && GOOGLE_COLOR_IDS[Number(text)]) {
    return GOOGLE_COLOR_NAMES[GOOGLE_COLOR_IDS[Number(text)]];
  }
  return GOOGLE_COLOR_NAMES[text.toUpperCase()] || null;
}

function eventColor(raw) {
  for (const value of [raw.color, raw.colorId, raw.eventColor, raw.backgroundColor, raw.colorHex]) {
    const color = parseColor(value);
    if (color) return color;
  }
  return null;
}

function calendarOwnColor(calendar) {
  if (!calendar) return null;
  for (const value of [calendar.color, calendar.backgroundColor, calendar.colorHex, calendar.colorId]) {
    const color = parseColor(value);
    if (color) return color;
  }
  return null;
}

function pickTime(value) {
  if (!value) return null;
  if (typeof value === "object") return value.dateTime || value.date || null;
  return value;
}

function normTitle(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/^[^a-z0-9]+/i, "")
    .replace(/\s+/g, " ")
    .trim();
}

function titlesMatch(a, b) {
  if (!a || !b) return false;
  if (a === b) return true;
  const [short, long] = a.length <= b.length ? [a, b] : [b, a];
  return short.length >= 8 && long.startsWith(short);
}

function localDateString(ms) {
  const d = new Date(ms);
  const pad = n => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function dayCountBetween(startDate, endDate) {
  const toUtc = str => {
    const [y, m, d] = str.split("-").map(Number);
    return Date.UTC(y, m - 1, d);
  };
  return Math.max(1, Math.round((toUtc(endDate) - toUtc(startDate)) / 86400000));
}

// Works out whether an event is a Reclaim task block, a habit block or a
// normal event. Uses IDs when Reclaim provides them, then falls back to
// matching the title against the task and habit lists.
function classifyEvent(raw, context) {
  const typeText = String(
    raw.reclaimEventType || raw.eventType || raw.type || raw.eventSubType || raw.subType || ""
  ).toUpperCase();
  const managed = Boolean(raw.reclaimManaged) || /TASK|HABIT|ASSIGN/.test(typeText);

  const taskIdCandidates = [
    raw.taskId, raw.assist && raw.assist.taskId, raw.assignment && raw.assignment.taskId,
    raw.sourceTaskId, raw.reclaimTaskId
  ].filter(v => v != null);
  const habitIdCandidates = [
    raw.habitLineageId, raw.habitId, raw.lineageId, raw.assist && raw.assist.habitLineageId,
    raw.assist && raw.assist.habitId, raw.smartHabitLineageId
  ].filter(v => v != null);

  let taskId = taskIdCandidates.find(id => context.taskIds.has(String(id))) ?? null;
  let habitId = habitIdCandidates.find(id => context.habitIds.has(String(id))) ?? null;

  const title = normTitle(raw.title || raw.summary || raw.name);

  if (taskId == null && habitId == null && (managed || context.matchUnmanaged)) {
    const task = context.tasks.find(t => titlesMatch(title, normTitle(t.title)));
    const habit = context.habits.find(h => titlesMatch(title, normTitle(h.title)));
    if (task && (!habit || managed)) taskId = task.id;
    else if (habit) habitId = habit.id;
  }

  if (taskId != null) return { kind: "task", taskId, habitId: null, managed: true };
  if (habitId != null) return { kind: "habit", taskId: null, habitId, managed: true };
  if (managed) {
    const hint = /HABIT/.test(typeText) ? "habit" : /TASK/.test(typeText) ? "task" : "event";
    return { kind: hint, taskId: null, habitId: null, managed: true };
  }
  return { kind: "event", taskId: null, habitId: null, managed: false };
}

// Returns one or more normalized events (an all-day event spanning several
// days becomes one entry per day).
function normalizeEvent(raw, context = { tasks: [], habits: [], taskIds: new Set(), habitIds: new Set() }, calendarColor = "#315f91") {
  const startRaw = pickTime(raw.eventStart) || pickTime(raw.start) || pickTime(raw.startTime);
  const endRaw = pickTime(raw.eventEnd) || pickTime(raw.end) || pickTime(raw.endTime) || startRaw;
  if (!startRaw) return [];

  const dateOnly = typeof startRaw === "string" && /^\d{4}-\d{2}-\d{2}$/.test(startRaw);
  const isAllDay = Boolean(raw.allDay || raw.isAllDay || dateOnly);
  const info = classifyEvent(raw, context);
  const baseId = String(raw.eventId ?? raw.id ?? `${startRaw}-${raw.title || "event"}`);
  const id = raw.calendarId != null ? `${raw.calendarId}:${baseId}` : baseId;
  const title = raw.title || raw.summary || raw.name || "Busy";
  const color = info.managed ? MANAGED_COLOR : calendarColor;

  const common = {
    title,
    color,
    kind: info.kind,
    taskId: info.taskId,
    habitId: info.habitId,
    reclaimManaged: info.managed,
    calendarId: raw.calendarId ?? null,
    eventCategory: raw.eventCategory || raw.category || "",
    status: raw.status || "CONFIRMED"
  };

  if (isAllDay) {
    const startDate = String(startRaw).slice(0, 10);
    const endDate = String(endRaw).slice(0, 10);
    const days = Math.min(14, dayCountBetween(startDate, endDate));
    const [y, m, d] = startDate.split("-").map(Number);
    const out = [];
    for (let i = 0; i < days; i++) {
      const date = new Date(Date.UTC(y, m - 1, d + i)).toISOString().slice(0, 10);
      out.push({
        ...common, id: `${id}#${date}`, allDay: true, date,
        startMs: new Date(`${date}T00:00:00`).getTime(),
        endMs: new Date(`${date}T23:59:59`).getTime(),
        start: 0, end: 24
      });
    }
    return out;
  }

  const startMs = new Date(startRaw).getTime();
  const endMs = new Date(endRaw).getTime();
  if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs <= startMs) return [];

  const toDec = ms => {
    const dt = new Date(ms);
    return dt.getHours() + dt.getMinutes() / 60 + dt.getSeconds() / 3600;
  };
  return [{ ...common, id, allDay: false, startMs, endMs, start: toDec(startMs), end: toDec(endMs) }];
}

function listFrom(payload, keys = ["events", "data", "items", "calendars"]) {
  if (Array.isArray(payload)) return payload;
  if (payload && typeof payload === "object") {
    for (const key of keys) if (Array.isArray(payload[key])) return payload[key];
  }
  return [];
}

function eventKey(raw) {
  const start = pickTime(raw.eventStart) || pickTime(raw.start) || pickTime(raw.startTime) || "";
  return `${raw.calendarId ?? ""}|${raw.eventId ?? raw.id ?? ""}|${start}|${raw.title || raw.summary || ""}`;
}

// Reclaim connects more than one calendar. Asking for "all connected"
// plus each calendar by ID makes sure secondary calendars are included.
async function fetchAllCalendarEvents(apiKey, windowStart, windowEnd) {
  const debug = { calendars: [], attempts: [] };
  const merged = new Map();

  let calendars = [];
  try {
    calendars = listFrom(await reclaimRequest("/api/calendars", apiKey));
    debug.calendars = calendars.map(c => ({
      id: c.id, name: c.name || c.summary || c.email || null,
      primary: Boolean(c.primary || c.isPrimary), connectionId: c.connectionId ?? null
    }));
  } catch (error) {
    debug.attempts.push({ query: "/api/calendars", error: error.message });
  }

  const dateStart = localDateString(windowStart.getTime());
  const dateEnd = localDateString(windowEnd.getTime());
  const q = encodeURIComponent;

  const queries = [
    `/api/events?start=${dateStart}&end=${dateEnd}&allConnected=true&sourceDetails=true`,
    `/api/events?start=${q(windowStart.toISOString())}&end=${q(windowEnd.toISOString())}&allConnected=true`,
    `/api/events?start=${q(windowStart.toISOString())}&end=${q(windowEnd.toISOString())}`,
    ...calendars.map(c => `/api/events?start=${dateStart}&end=${dateEnd}&calendarIds=${q(c.id)}&sourceDetails=true`)
  ];

  for (const query of queries) {
    try {
      const list = listFrom(await reclaimRequest(query, apiKey));
      let added = 0;
      for (const item of list) {
        const key = eventKey(item);
        if (!merged.has(key)) { merged.set(key, item); added++; }
      }
      debug.attempts.push({ query, returned: list.length, added });
    } catch (error) {
      debug.attempts.push({ query, error: error.message });
    }
  }

  return { events: Array.from(merged.values()), calendars, debug };
}

async function fetchReclaimData(options = {}) {
  const config = loadReclaimConfig();
  if (!config.apiKey) {
    return {
      configured: false, tasks: [], habits: [], events: [],
      error: "No Reclaim API key set (add one in DailyView Settings)"
    };
  }

  const nowMs = Number(options.nowMs) || (options.now ? new Date(options.now).getTime() : Date.now());
  const windowStart = new Date(nowMs);
  windowStart.setHours(0, 0, 0, 0);
  windowStart.setDate(windowStart.getDate() - 1);
  const windowEnd = new Date(windowStart);
  windowEnd.setDate(windowEnd.getDate() + 16);

  const [rawTasks, rawSmartHabits, eventResult] = await Promise.all([
    reclaimRequest("/api/tasks", config.apiKey).catch(() => []),
    reclaimRequest("/api/smart-habits", config.apiKey).catch(() => []),
    fetchAllCalendarEvents(config.apiKey, windowStart, windowEnd)
  ]);

  const taskList = listFrom(rawTasks, ["tasks", "data"]);
  const habitList = listFrom(rawSmartHabits, ["habits", "smartHabits", "data"]);

  const includeArchived = Boolean(options.includeArchived);
  const tasks = taskList
    .filter(t => !t.deleted && (includeArchived || (t.status !== "ARCHIVED" && t.status !== "COMPLETE")))
    .map(normalizeTask);
  const habits = habitList
    .filter(h => h.status !== "ARCHIVED" && h.status !== "DELETED")
    .map(normalizeSmartHabit);

  // Match against every task, including archived and completed ones, so
  // their old calendar blocks are still recognized.
  const allTasks = taskList.filter(t => !t.deleted).map(normalizeTask);
  const context = {
    tasks: allTasks,
    habits,
    taskIds: new Set(allTasks.map(t => String(t.id))),
    habitIds: new Set(habits.map(h => String(h.id))),
    matchUnmanaged: false
  };

  // Primary calendar first so it gets the first color.
  const calendars = eventResult.calendars.slice().sort((a, b) =>
    Number(Boolean(b.primary || b.isPrimary)) - Number(Boolean(a.primary || a.isPrimary)));
  const colorFor = raw => {
    const direct = eventColor(raw);
    if (direct) return direct;
    const index = calendars.findIndex(c => String(c.id) === String(raw.calendarId));
    return calendarOwnColor(calendars[index]) || CALENDAR_COLORS[(index < 0 ? 0 : index) % CALENDAR_COLORS.length];
  };

  const seenSlots = new Set();
  const events = [];
  eventResult.events
    .filter(e => e.status !== "CANCELLED" && e.status !== "DELETED")
    // Reclaim's own copies of events synced between calendars.
    .filter(e => !/SYNC/.test(String(e.reclaimEventType || e.eventType || "").toUpperCase()))
    .forEach(raw => {
      normalizeEvent(raw, context, colorFor(raw)).forEach(event => {
        const slot = `${event.title}|${event.startMs}|${event.endMs}`;
        if (seenSlots.has(slot)) return;
        seenSlots.add(slot);
        events.push(event);
      });
    });

  // Next scheduled block for each task and habit (from the calendar).
  const nowReal = Date.now();
  const nextBlock = { task: new Map(), habit: new Map() };
  events.forEach(event => {
    if (event.allDay || event.endMs <= nowReal) return;
    const id = event.kind === "task" ? event.taskId : event.kind === "habit" ? event.habitId : null;
    if (id == null) return;
    const map = nextBlock[event.kind];
    const key = String(id);
    if (!map.has(key) || event.startMs < map.get(key)) map.set(key, event.startMs);
  });
  tasks.forEach(task => { task.nextStartMs = nextBlock.task.get(String(task.id)) ?? null; });
  habits.forEach(habit => { habit.startMs = nextBlock.habit.get(String(habit.id)) ?? null; });

  // Order of the task list. rank 0 is the top.
  const priorityValue = t => Number(String(t.priority || "P4").replace(/\D/g, "")) || 4;
  const sorters = {
    // The order Reclaim plans to do the work: earliest scheduled block first,
    // then tasks with nothing scheduled in Reclaim's own order.
    schedule: (a, b) => {
      const x = a.nextStartMs, y = b.nextStartMs;
      if (x != null && y != null) return x - y || a.index - b.index;
      if (x != null) return -1;
      if (y != null) return 1;
      return a.index - b.index;
    },
    index: (a, b) => a.index - b.index,
    sortKey: (a, b) => a.sortKey - b.sortKey,
    priority: (a, b) => priorityValue(a) - priorityValue(b) || (a.dueMs ?? Infinity) - (b.dueMs ?? Infinity)
  };
  const baseSorter = sorters[config.taskOrder] || sorters.schedule;
  // Whatever order is chosen, a task that is started in Reclaim goes first,
  // then tasks marked Up Next in Reclaim.
  const tier = t => (t.active ? 0 : t.onDeck ? 1 : 2);
  tasks.sort((a, b) => tier(a) - tier(b) || baseSorter(a, b));
  tasks.forEach((task, position) => { task.rank = position; });

  // Extra detail for check-reclaim.js only (kept out of the normal refresh).
  const extraDebug = {};
  if (options.includeRaw) {
    const flagged = t => (t.status === "IN_PROGRESS" || t.onDeck ? 1 : 0);
    extraDebug.rawTaskSample = taskList
      .filter(t => !t.deleted)
      .sort((a, b) => flagged(b) - flagged(a))
      .slice(0, 5);
    try {
      extraDebug.plannerCurrent = await reclaimRequest("/api/planner/current/user", config.apiKey);
    } catch (error) {
      extraDebug.plannerCurrent = { error: error.message };
    }
  }

  return {
    configured: true,
    tasks,
    habits,
    events,
    debug: { ...eventResult.debug, taskOrder: config.taskOrder, ...extraDebug },
    error: null
  };
}

// Marks a task done in Reclaim. Tries Reclaim's planner endpoint first, then
// a plain status update. Returns { connected, ok, message } so the dashboard
// can show a failure instead of silently staying out of sync.
async function completeTask(taskId) {
  const config = loadReclaimConfig();
  if (!config.apiKey) {
    return { connected: false, localOnly: true };
  }

  const id = encodeURIComponent(taskId);
  const attempts = [
    () => reclaimRequest(`/api/planner/done/task/${id}`, config.apiKey, { method: "POST" }),
    () => reclaimRequest(`/api/tasks/${id}`, config.apiKey, { method: "PATCH", body: { status: "COMPLETE" } })
  ];

  const errors = [];
  for (const attempt of attempts) {
    try {
      await attempt();
      return { connected: true, ok: true };
    } catch (error) {
      errors.push(error.message);
    }
  }
  console.warn("[DailyView] Could not complete task in Reclaim:", errors);
  return { connected: true, ok: false, message: `Reclaim did not accept completion: ${errors.join(" | ")}`.slice(0, 300) };
}

// Habit completion is tracked locally in DailyView; Reclaim has no API for it.
async function completeHabit(_habitId) {
  return { ok: true, localOnly: true };
}

// Starting work: Reclaim's planner endpoint for tasks (undocumented).
async function startWork(item = {}) {
  const config = loadReclaimConfig();
  if (!config.apiKey) return { connected: false };
  if (item.type !== "task") {
    return { connected: true, ok: false, message: "Reclaim can only start tasks from here" };
  }
  try {
    await reclaimRequest(`/api/planner/start/task/${encodeURIComponent(item.id)}`, config.apiKey, { method: "POST" });
    return { connected: true, ok: true };
  } catch (error) {
    return { connected: true, ok: false, message: error.message };
  }
}

// Stops the timer on a task started with startWork (undocumented endpoint).
async function stopWork(item = {}) {
  const config = loadReclaimConfig();
  if (!config.apiKey) return { connected: false };
  if (item.type !== "task") {
    return { connected: true, ok: false, message: "Only tasks can be stopped from here" };
  }
  try {
    await reclaimRequest(`/api/planner/stop/task/${encodeURIComponent(item.id)}`, config.apiKey, { method: "POST" });
    return { connected: true, ok: true };
  } catch (error) {
    return { connected: true, ok: false, message: error.message };
  }
}

// Un-completing stays local for now.
async function restartTask(_taskId) {
  return { connected: false, localOnly: true };
}

module.exports = {
  loadReclaimConfig,
  fetchReclaimData,
  completeTask,
  completeHabit,
  startWork,
  stopWork,
  restartTask,
  completeReclaimTask: completeTask,
  normalizeTask,
  normalizeSmartHabit,
  normalizeEvent
};
