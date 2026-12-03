/* =========================================
   DAILYVIEW - MAIN DASHBOARD
   Sample-data prototype; account connections
   will be added after the interface is tested.
   ========================================= */

// The PC clock is three hours behind the dashboard clock.
// Change this to 0 if the PC clock is corrected later.
const CLOCK_OFFSET_HOURS = 3;

const STORAGE_KEYS = {
  completedTasks: "dailyview-completed-tasks",
  completedHabits: "dailyview-completed-habits",
  pinnedReminders: "dailyview-pinned-reminders"
};

// =========================================
// TIME HELPERS
// =========================================

function getDashboardTime() {
  const now = new Date();
  now.setHours(now.getHours() + CLOCK_OFFSET_HOURS);
  return now;
}

function formatTime(date) {
  return date.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit"
  });
}

function formatHour(value) {
  const totalMinutes = Math.round(value * 60);
  const date = new Date(2000, 0, 1, 0, totalMinutes);

  return date.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit"
  });
}

function formatDuration(minutes) {
  const safeMinutes = Math.max(0, Number(minutes) || 0);
  const hours = Math.floor(safeMinutes / 60);
  const remainingMinutes = safeMinutes % 60;

  if (hours && remainingMinutes) return `${hours}h ${remainingMinutes}m`;
  if (hours) return `${hours}h`;
  return `${remainingMinutes}m`;
}

function makeSampleDueTime(daysFromToday, hour, minute) {
  const date = getDashboardTime();
  date.setDate(date.getDate() + daysFromToday);
  date.setHours(hour, minute, 0, 0);
  return date.getTime();
}

function loadStoredArray(key) {
  try {
    const value = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(value) ? value : [];
  } catch (error) {
    console.warn(`Could not read ${key} from local storage.`, error);
    return [];
  }
}

function saveStoredArray(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.warn(`Could not save ${key} to local storage.`, error);
  }
}

// =========================================
// SAMPLE TASKS
// =========================================

const tasks = [
  {
    id: 1,
    title: "Finish project report",
    dueAt: makeSampleDueTime(0, 17, 30),
    estimatedMinutes: 90,
    workedMinutes: 45,
    trueNext: true
  },
  {
    id: 2,
    title: "Review meeting notes",
    dueAt: makeSampleDueTime(0, 19, 0),
    estimatedMinutes: 45,
    workedMinutes: 15,
    trueNext: false
  },
  {
    id: 3,
    title: "Update project timeline",
    dueAt: makeSampleDueTime(1, 16, 0),
    estimatedMinutes: 120,
    workedMinutes: 30,
    trueNext: false
  },
  {
    id: 4,
    title: "Prepare weekly review",
    dueAt: makeSampleDueTime(2, 12, 0),
    estimatedMinutes: 60,
    workedMinutes: 0,
    trueNext: false
  },
  {
    id: 5,
    title: "Organize project files",
    dueAt: makeSampleDueTime(4, 15, 0),
    estimatedMinutes: 45,
    workedMinutes: 10,
    trueNext: false
  },
  {
    id: 6,
    title: "Submit lab pre-work",
    dueAt: makeSampleDueTime(1, 10, 0),
    estimatedMinutes: 40,
    workedMinutes: 0,
    trueNext: false
  },
  {
    id: 7,
    title: "Study for electronics quiz",
    dueAt: makeSampleDueTime(3, 18, 0),
    estimatedMinutes: 120,
    workedMinutes: 20,
    trueNext: false
  },
  {
    id: 8,
    title: "Clean up project repository",
    dueAt: makeSampleDueTime(6, 16, 0),
    estimatedMinutes: 60,
    workedMinutes: 0,
    trueNext: false
  }
];

let completedTasks = loadStoredArray(STORAGE_KEYS.completedTasks);

// =========================================
// SAMPLE HABITS
// =========================================

const habits = [
  {
    id: 1,
    title: "Laundry",
    detail: "Not completed today",
    cadence: "Weekly",
    daysAway: 0,
    completed: false,
    trueNext: false
  },
  {
    id: 2,
    title: "Clean room",
    detail: "Daily habit",
    cadence: "Daily",
    daysAway: 0,
    completed: false,
    trueNext: false
  },
  {
    id: 3,
    title: "Take a walk",
    detail: "Daily habit",
    cadence: "Daily",
    daysAway: 0,
    completed: true,
    trueNext: false
  }
];

let completedHabits = loadStoredArray(STORAGE_KEYS.completedHabits);

// =========================================
// SAMPLE CALENDAR EVENTS
// Times use decimal hours in 24-hour time.
// =========================================

const sampleEvents = [
  {
    id: 1,
    title: "Morning routine",
    start: 7,
    end: 8,
    color: "#64748b",
    trueNext: false
  },
  {
    id: 2,
    title: "Team meeting",
    start: 9,
    end: 10,
    color: "#315f91",
    trueNext: false
  },
  {
    id: 3,
    title: "Deep work",
    start: 10.5,
    end: 12,
    color: "#167d77",
    trueNext: false
  },
  {
    id: 4,
    title: "Lunch",
    start: 12,
    end: 13,
    color: "#64748b",
    trueNext: false
  },
  {
    id: 5,
    title: "Planning session",
    start: 13.5,
    end: 14.5,
    color: "#7054a6",
    trueNext: false
  },
  {
    id: 6,
    title: "Class",
    start: 15.25,
    end: 16.5,
    color: "#315f91",
    trueNext: false
  },
  {
    id: 7,
    title: "Focus time",
    start: 17,
    end: 18,
    color: "#167d77",
    trueNext: false
  },
  {
    id: 8,
    title: "Study group",
    start: 15.5,
    end: 16.25,
    color: "#8b5c9e",
    trueNext: false,
    kind: "event"
  },
  {
    id: 9,
    title: "15-minute sample task",
    start: 8.25,
    end: 8.5,
    color: "#e0b957",
    trueNext: false,
    kind: "task",
    taskId: 1
  },
  {
    id: 10,
    title: "Clean room",
    start: 8.5,
    end: 8.75,
    color: "#e0b957",
    trueNext: false,
    kind: "habit",
    habitId: 2
  },
  {
    id: 11,
    title: "Sam's birthday",
    allDay: true,
    dayOffset: 0,
    start: 0,
    end: 24,
    color: "#b5527a",
    kind: "event"
  },
  {
    id: 12,
    title: "Spring break begins",
    allDay: true,
    dayOffset: 1,
    start: 0,
    end: 24,
    color: "#2f7d6b",
    kind: "event"
  }
];

// =========================================
// DATA PROVIDER / FUTURE ACCOUNT INTEGRATION
// =========================================

const DashboardServices = {
  async refresh() {
    if (window.dailyView?.refreshDashboard) {
      return window.dailyView.refreshDashboard({ nowMs: getDashboardTime().getTime() });
    }
    return { mode: "demo", data: null };
  },

  async startWork(item) {
    if (window.dailyView?.startWork) {
      return window.dailyView.startWork(item);
    }
    return { connected: false, demo: true, message: "Reclaim is not connected." };
  },

  async stopWork(item) {
    if (window.dailyView?.stopWork) {
      return window.dailyView.stopWork(item);
    }
    return { connected: false, demo: true };
  },

  async openReclaim() {
    if (window.dailyView?.openReclaim) {
      return window.dailyView.openReclaim();
    }
  },

  async completeTask(taskId) {
    if (window.dailyView?.completeTask) {
      return window.dailyView.completeTask(taskId);
    }
    return { connected: false, demo: true };
  },

  async restartTask(taskId) {
    if (window.dailyView?.restartTask) {
      return window.dailyView.restartTask(taskId);
    }
    return { connected: false, demo: true };
  },

  async connectGoogle() {
    if (window.dailyView?.googleConnect) {
      return window.dailyView.googleConnect();
    }
    return { connected: false };
  },

  async completeHabit(_habitId) {
    // Habits are tracked locally in DailyView rather than mutated in Reclaim.
    return { connected: false, localOnly: true };
  },

  async exitScreenSaver() {
    if (window.dailyView?.exitScreenSaver) {
      return window.dailyView.exitScreenSaver();
    }
  }
};

const timedEvents = () => sampleEvents.filter(event => !event.allDay);

let calendarView = "day";
let calendarViewResetTimer = null;
let dashboardRefreshBusy = false;
let reclaimQueue = null;

function getUnfinishedWorkItems() {
  const queue = [];

  tasks.forEach(task => {
    const estimate = Number(task.estimatedMinutes) || 0;
    const worked = Number(task.workedMinutes) || 0;
    const isAtLeast75Percent = estimate > 0 && worked / estimate >= 0.75;
    if (!isTaskComplete(task) && !isAtLeast75Percent) {
      queue.push({ type: "task", item: task, sortAt: task.dueAt });
    }
  });

  habits.forEach(habit => {
    if (!isHabitComplete(habit)) {
      queue.push({ type: "habit", item: habit, sortAt: habit.nextAt || Date.now() });
    }
  });

  return queue.sort((a, b) => {
    if (a.item.trueNext !== b.item.trueNext) return a.item.trueNext ? -1 : 1;
    // Connected: Up Next is the top of Reclaim's priority list, so tasks
    // (which have a priority rank) come before habits.
    if (connectedMode && a.type !== b.type) return a.type === "task" ? -1 : 1;
    if (a.item.rank != null && b.item.rank != null && a.item.rank !== b.item.rank) {
      return a.item.rank - b.item.rank;
    }
    return a.sortAt - b.sortAt;
  });
}

function getNextWorkItemAfterCurrent() {
  if (connectedMode) {
    const queued = getQueueNextItem(["task", "habit"]);
    if (queued) return queued;
  }
  const workItems = getUnfinishedWorkItems();
  return workItems[0] || null;
}

// =========================================
// CONNECTED MODE (Reclaim + Google Calendar)
// =========================================

let connectedMode = false;
const connectedLoaded = { tasks: false, habits: false, events: false };

function getQueueNextItem(types = ["task", "habit", "event"]) {
  if (!Array.isArray(reclaimQueue) || !reclaimQueue.length) return null;
  const nowMs = getDashboardTime().getTime();
  const sources = { task: tasks, habit: habits, event: sampleEvents };

  for (const entry of reclaimQueue) {
    if (!types.includes(entry.type)) continue;
    const item = sources[entry.type].find(candidate => String(candidate.id) === String(entry.id));
    if (!item) continue;

    if (entry.type === "task" && isTaskComplete(item)) continue;
    if (entry.type === "habit" && isHabitComplete(item)) continue;

    if (Number.isFinite(entry.startMs) && Number.isFinite(entry.endMs) && entry.endMs > entry.startMs) {
      if (entry.endMs <= nowMs) continue;
      if ((nowMs - entry.startMs) / (entry.endMs - entry.startMs) >= 0.75) continue;
    }

    if (entry.type === "task" && item.estimatedMinutes > 0 &&
        item.workedMinutes / item.estimatedMinutes >= 0.75) continue;

    return { type: entry.type, item };
  }
  return null;
}

function findMatchingTaskForEvent(event) {
  if (event.taskId != null) {
    const byId = tasks.find(t => String(t.id) === String(event.taskId));
    if (byId) return byId;
  }
  if (event.title) {
    const norm = String(event.title).toLowerCase().replace(/^(work on|focus:|task:)\s*/i, "").trim();
    const byTitle = tasks.find(t => {
      const tNorm = String(t.title || "").toLowerCase().trim();
      return tNorm && (tNorm === norm || norm.includes(tNorm) || tNorm.includes(norm));
    });
    if (byTitle) return byTitle;
  }
  return null;
}

function applyProviderData(data) {
  if (!data) return;
  connectedMode = true;

  const todayStart = getDashboardTime();
  todayStart.setHours(0, 0, 0, 0);
  const dayDiff = date => {
    const day = new Date(date);
    day.setHours(0, 0, 0, 0);
    return Math.round((day - todayStart) / 86400000);
  };

  if (Array.isArray(data.tasks)) {
    connectedLoaded.tasks = true;
    tasks.splice(0, tasks.length, ...data.tasks.map(task => {
      const dueRaw = task.dueMs ?? task.dueAt ?? null;
      return {
        id: task.id,
        title: task.title,
        dueAt: dueRaw ?? (getDashboardTime().getTime() + 30 * 86400000),
        estimatedMinutes: task.estimatedMinutes ?? 0,
        workedMinutes: task.workedMinutes ?? 0,
        rank: task.rank ?? task.index ?? null,
        completed: Boolean(task.completed),
        onDeck: Boolean(task.onDeck),
        active: Boolean(task.active),
        trueNext: false
      };
    }));
  }

  if (Array.isArray(data.habits)) {
    connectedLoaded.habits = true;
    habits.splice(0, habits.length, ...data.habits.map(habit => {
      const startMs = habit.startMs ?? Date.now();
      return {
        id: habit.id,
        lineageId: habit.lineageId ?? habit.id,
        eventId: habit.eventId ?? null,
        title: habit.title,
        detail: habit.detail || habit.cadence || "Daily",
        cadence: habit.cadence || habit.recurrenceType || "Daily",
        daysAway: Math.max(0, dayDiff(new Date(startMs + CLOCK_OFFSET_HOURS * 3600000))),
        completed: false,
        trueNext: false
      };
    }));
  }

  if (Array.isArray(data.events)) {
    connectedLoaded.events = true;
    const converted = [];

    data.events.forEach(event => {
      if (event.allDay) {
        let dayOffset = 0;
        if (event.date) {
          const [year, month, day] = event.date.split("-").map(Number);
          dayOffset = dayDiff(new Date(year, month - 1, day));
        } else if (Number.isFinite(event.startMs)) {
          dayOffset = dayDiff(new Date(event.startMs + CLOCK_OFFSET_HOURS * 3600000));
        }
        if (dayOffset < -1 || dayOffset > 13) return;
        converted.push({
          id: event.id,
          title: event.title,
          allDay: true,
          dayOffset,
          start: 0,
          end: 24,
          color: event.color || "#315f91",
          kind: "event",
          trueNext: false
        });
        return;
      }

      const startMs = Number.isFinite(event.startMs) ? event.startMs : new Date(event.start || 0).getTime();
      const endMs = Number.isFinite(event.endMs) ? event.endMs : new Date(event.end || 0).getTime();
      if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs <= startMs) return;

      // Reclaim times are exact moments. The PC clock is off by
      // CLOCK_OFFSET_HOURS, so shift them the same way the dashboard
      // clock is shifted before reading the wall-clock hours.
      const offsetMs = CLOCK_OFFSET_HOURS * 3600000;
      const startDate = new Date(startMs + offsetMs);
      const endDate = new Date(endMs + offsetMs);
      const dayOffset = dayDiff(startDate);
      if (dayOffset < -1 || dayOffset > 13) return;

      const start = startDate.getHours() + startDate.getMinutes() / 60;
      const end = dayDiff(endDate) > dayOffset
        ? 24
        : endDate.getHours() + endDate.getMinutes() / 60;
      if (end <= start) return;

      const kind = event.kind || (event.taskId != null ? "task" : (event.habitId != null ? "habit" : "event"));

      converted.push({
        id: event.id,
        title: event.title,
        dayOffset,
        start,
        end,
        color: event.color || "#315f91",
        kind,
        taskId: event.taskId ?? null,
        habitId: event.habitId ?? null,
        managed: Boolean(event.reclaimManaged),
        trueNext: false
      });
    });

    sampleEvents.splice(0, sampleEvents.length, ...converted);
  }

  if (Array.isArray(data.queue)) reclaimQueue = data.queue;

  ["tasks", "habits", "events"].forEach(key => {
    if (connectedLoaded[key]) return;
    if (key === "tasks") tasks.splice(0, tasks.length);
    if (key === "habits") habits.splice(0, habits.length);
    if (key === "events") sampleEvents.splice(0, sampleEvents.length);
  });

  lastTaskSignature = null;
  lastHabitSignature = null;
  lastCalendarSignature = null;
}

function showWorkStatus(message, isError = false) {
  const status = document.getElementById("work-status");
  if (!status) return;
  status.textContent = message || "";
  // Errors are larger and red so they are noticeable from across the room.
  status.style.color = isError ? "#ed9ba6" : "";
  status.style.fontSize = isError ? "13px" : "";
}

function renderSyncStatus(result) {
  const el = document.getElementById("sync-status");
  const googleButton = document.getElementById("google-connect");
  if (!el) return;

  const status = result?.status;
  if (!status) {
    el.textContent = result?.mode === "error" ? "Sync error" : "";
    return;
  }

  const parts = [];
  const describe = (name, info) => {
    if (!info.configured) return;
    parts.push(info.connected
      ? (info.error ? `${name} ⚠ ${info.error}` : `${name} ✓`)
      : `${name} ✗${info.error ? " " + info.error : ""}`);
  };
  describe("Reclaim", status.reclaim);
  describe("Google", status.google);

  if (!parts.length) {
    el.textContent = "Demo data";
  } else {
    const time = formatTime(new Date(status.syncedAt));
    el.textContent = `${parts.join(" · ")} · ${time}`;
  }
  el.classList.toggle("has-error", parts.some(part => /[✗⚠]/.test(part)));

  const needsGoogle = status.google.configured && !status.google.connected;
  if (googleButton) googleButton.classList.toggle("hidden", !needsGoogle);
}

function getCalendarNextItem() {
  const now = getDashboardTime();
  const currentHour = now.getHours() + now.getMinutes() / 60;
  return timedEvents()
    .filter(item => (item.dayOffset || 0) === 0 && item.end > currentHour)
    .sort((a, b) => a.start - b.start)[0] || null;
}

function setCalendarView(view) {
  if (!["day", "two-day", "week"].includes(view)) return;
  calendarView = view;
  const label = document.getElementById("calendar-view-toggle");
  if (label) {
    label.textContent = view === "day" ? "DAY VIEW" :
      view === "two-day" ? "2-DAY VIEW" : "WEEK VIEW";
  }
  renderCalendar();
  resetCalendarViewTimer();
}

function cycleCalendarView() {
  const views = ["day", "two-day", "week"];
  const next = (views.indexOf(calendarView) + 1) % views.length;
  setCalendarView(views[next]);
}

function resetCalendarViewTimer() {
  if (calendarViewResetTimer) clearTimeout(calendarViewResetTimer);
  calendarViewResetTimer = setTimeout(() => setCalendarView("day"), 180000);
}

async function refreshDashboardData() {
  if (dashboardRefreshBusy) return;
  dashboardRefreshBusy = true;
  try {
    const result = await DashboardServices.refresh();
    renderSyncStatus(result);
    const providerPayload = result?.mode === "connected" && result.data
      ? result.data
      : (result && (result.source === "reclaim" || result.configured) &&
        (Array.isArray(result.tasks) || Array.isArray(result.habits) || Array.isArray(result.events))
        ? result
        : null);
    if (providerPayload) {
      applyProviderData(providerPayload);
    }
  } catch (error) {
    console.warn("Dashboard refresh failed; keeping the last available data.", error);
  } finally {
    dashboardRefreshBusy = false;
    if (connectedLoaded.tasks) prunePinnedReminders();
    renderTasks();
    renderHabits();
    renderPinnedReminders();
    renderTrueNext();
    renderNextEvent();
    renderCalendar();
  }
}

// =========================================
// COMPLETION AND PIN STATE
// =========================================

let pinnedReminders = loadStoredArray(STORAGE_KEYS.pinnedReminders).slice(0, 5);

function isTaskComplete(task) {
  if (typeof task === "object" && task !== null && task.completed) return true;
  const targetId = String(typeof task === "object" && task !== null ? task.id : task);
  return completedTasks.some(id => String(id) === targetId);
}

function isHabitComplete(habit) {
  const targetId = String(typeof habit === "object" && habit !== null ? habit.id : habit);
  return completedHabits.some(id => String(id) === targetId);
}

function saveCompletionState() {
  saveStoredArray(STORAGE_KEYS.completedTasks, completedTasks);
  saveStoredArray(STORAGE_KEYS.completedHabits, completedHabits);
}

// A finished task can no longer be unpinned from the list, so drop its pin.
function prunePinnedReminders(finishedTaskId = null) {
  const before = pinnedReminders.length;
  pinnedReminders = pinnedReminders.filter(pin => {
    if (pin.type !== "task") return true;
    if (finishedTaskId != null && String(pin.id) === String(finishedTaskId)) return false;
    if (!tasks.length) return true; // tasks failed to load; keep pins as they are
    const task = tasks.find(item => String(item.id) === String(pin.id));
    return !!task && !isTaskComplete(task);
  });
  if (pinnedReminders.length !== before) {
    saveStoredArray(STORAGE_KEYS.pinnedReminders, pinnedReminders);
    renderPinnedReminders();
  }
}

async function toggleTaskComplete(taskId) {
  const targetKey = String(taskId);
  const wasComplete = completedTasks.some(id => String(id) === targetKey);
  const previousCompleted = [...completedTasks];

  if (wasComplete) {
    completedTasks = completedTasks.filter(id => String(id) !== targetKey);
  } else {
    completedTasks = [...completedTasks, taskId];
  }

  saveStoredArray(STORAGE_KEYS.completedTasks, completedTasks);
  if (!wasComplete) prunePinnedReminders(taskId);
  lastTaskSignature = null;
  lastCalendarSignature = null;
  renderTasks();
  renderAllTasks();
  renderTrueNext();
  renderNextEvent();
  renderCalendar();

  if (window.dailyView?.completeTask) {
    const revert = message => {
      completedTasks = previousCompleted;
      saveStoredArray(STORAGE_KEYS.completedTasks, completedTasks);
      showWorkStatus(message, true);
      lastTaskSignature = null;
      lastCalendarSignature = null;
      renderTasks();
      renderAllTasks();
      renderTrueNext();
      renderNextEvent();
      renderCalendar();
    };

    try {
      const title = tasks.find(t => String(t.id) === targetKey)?.title || "task";
      const result = wasComplete
        ? await DashboardServices.restartTask(taskId)
        : await DashboardServices.completeTask(taskId);

      if (result?.connected && result.ok === false) {
        console.warn("[DailyView] Reclaim rejected the change:", result.message);
        revert(result.message || "Reclaim did not accept the change");
        return;
      }

      if (result?.connected && !wasComplete) {
        // Reclaim only lists open tasks. If it still lists this one after a
        // moment, the completion did not take, so bring the task back.
        await sleep(2500);
        while (dashboardRefreshBusy) await sleep(300);
        await refreshDashboardData();
        const stillOpen = tasks.some(t => String(t.id) === targetKey);
        if (stillOpen && completedTasks.some(id => String(id) === targetKey)) {
          revert(`Reclaim still shows "${title}" as open, so it was not completed there`);
        }
      } else if (result?.connected) {
        refreshDashboardData();
      }
    } catch (error) {
      console.warn("Task completion request failed.", error);
      if (!wasComplete) revert("Could not reach Reclaim to complete this task");
    }
  }
}

// Forget locally completed habits and reload today's habits from Reclaim.
async function resetHabits() {
  completedHabits = [];
  saveStoredArray(STORAGE_KEYS.completedHabits, completedHabits);
  lastHabitSignature = null;
  lastCalendarSignature = null;
  renderHabits();
  renderTrueNext();
  renderCalendar();
  await refreshDashboardData();
}

async function toggleHabitComplete(habitId) {
  const targetKey = String(habitId);
  const wasComplete = completedHabits.some(id => String(id) === targetKey);

  if (wasComplete) {
    completedHabits = completedHabits.filter(id => String(id) !== targetKey);
  } else {
    completedHabits = [...completedHabits, habitId];
  }

  saveStoredArray(STORAGE_KEYS.completedHabits, completedHabits);
  lastHabitSignature = null;
  lastCalendarSignature = null;
  renderHabits();
  renderTrueNext();
  renderCalendar();
}

// =========================================
// CLOCK AND DATE
// =========================================

function updateClock() {
  const now = getDashboardTime();
  const dateText = now.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric"
  });

  const clock = document.getElementById("clock");
  const date = document.getElementById("date");
  const calendarDate = document.getElementById("calendar-date");

  if (clock) clock.textContent = formatTime(now);
  if (date) date.textContent = dateText;
  if (calendarDate) calendarDate.textContent = dateText;

  // Screen saver time screen (same shifted dashboard clock).
  const timeScreenClock = document.getElementById("time-screen-clock");
  const timeScreenDate = document.getElementById("time-screen-date");
  if (timeScreenClock) timeScreenClock.textContent = formatTime(now);
  if (timeScreenDate) timeScreenDate.textContent = dateText;
}

// =========================================
// TASK DATE / PRIORITY HELPERS
// =========================================

function getDayColorClass(daysAway, overdue = false) {
  if (overdue || daysAway < 0) return "overdue";
  if (daysAway === 0) return "today";
  if (daysAway === 1) return "tomorrow";
  return "later";
}

function getWeekColorClass(daysAway) {
  if (daysAway < 0) return "overdue";
  if (daysAway <= 7) return "this-week";
  if (daysAway <= 14) return "next-week";
  return "later";
}

const ITEM_COLORS = {
  overdue: "#d9707e",
  today: "#e0b957",
  tomorrow: "#5b9be0",
  "this-week": "#e0b957",
  "next-week": "#5b9be0",
  later: "#8b95a3"
};

function isUpNext(type, id) {
  const next = getTrueNextItem();
  return !!next && next.type === type && String(next.item.id) === String(id);
}

function getTaskDateInfo(task) {
  const due = new Date(task.dueAt);
  const now = getDashboardTime();
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);

  const dueDay = new Date(due);
  dueDay.setHours(0, 0, 0, 0);
  const daysAway = Math.floor((dueDay - today) / 86400000);
  const overdue = due < today;

  let label;
  if (overdue) {
    label = `Overdue · ${due.toLocaleDateString("en-US", { month: "short", day: "numeric" })}`;
  } else if (daysAway === 0) {
    label = "Today";
  } else if (daysAway === 1) {
    label = "Tomorrow";
  } else if (daysAway <= 7) {
    label = due.toLocaleDateString("en-US", { weekday: "long" });
  } else {
    label = due.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
  }

  label += ` · ${formatTime(due)}`;

  const priorityClass = getDayColorClass(daysAway, overdue);

  return { due, overdue, daysAway, label, priorityClass };
}

// =========================================
// TASK LIST
// =========================================

let lastTaskSignature = null;
let lastHabitSignature = null;

function captureCardPositions(list) {
  const tops = new Map();
  [...list.children].forEach(el => {
    if (el.dataset.key) tops.set(el.dataset.key, el.getBoundingClientRect().top);
  });
  return tops;
}

function animateCardMotion(list, previousTops) {
  if (!previousTops.size) return;
  [...list.children].forEach(el => {
    const key = el.dataset.key;
    if (!key) return;
    if (previousTops.has(key)) {
      const delta = previousTops.get(key) - el.getBoundingClientRect().top;
      if (Math.abs(delta) > 1) {
        el.animate(
          [{ transform: `translateY(${delta}px)` }, { transform: "translateY(0)" }],
          { duration: 320, easing: "ease" }
        );
      }
    } else {
      el.animate(
        [{ opacity: 0, transform: "translateY(13px)" }, { opacity: 1, transform: "translateY(0)" }],
        { duration: 280, easing: "ease" }
      );
    }
  });
}

function renderTasks() {
  const list = document.getElementById("task-list");
  const count = document.getElementById("task-count");
  const progressBar = document.getElementById("progress-bar");

  if (!list || !count || !progressBar) return;

  const active = tasks
    .filter(task => !isTaskComplete(task))
    .sort((a, b) => {
      const aNext = isUpNext("task", a.id);
      const bNext = isUpNext("task", b.id);
      if (aNext !== bNext) return aNext ? -1 : 1;
      if (a.rank != null && b.rank != null) return a.rank - b.rank;
      return a.dueAt - b.dueAt;
    });

  count.textContent = `${active.length} remaining`;

  const completedCount = tasks.filter(isTaskComplete).length;
  const percent = tasks.length
    ? completedCount / tasks.length * 100
    : 0;

  progressBar.style.width = `${percent}%`;

  const taskSignature = JSON.stringify([
    tasks.map(t => [t.id, t.title, t.estimatedMinutes, t.workedMinutes, t.rank,
      getTaskDateInfo(t).label, isUpNext("task", t.id)]),
    completedTasks
  ]);
  if (taskSignature === lastTaskSignature && list.children.length) return;
  lastTaskSignature = taskSignature;

  const previousTops = captureCardPositions(list);
  list.innerHTML = "";

  active.forEach((task, index) => {
    const dateInfo = getTaskDateInfo(task);
    const estimated = Number(task.estimatedMinutes) || 0;
    const worked = Number(task.workedMinutes) || 0;
    const workPercent = estimated > 0
      ? Math.min(100, worked / estimated * 100)
      : 0;

    const item = document.createElement("div");
    item.className = `task ${dateInfo.priorityClass}`;
    item.dataset.taskId = task.id;
    item.dataset.key = task.id;

    if (isUpNext("task", task.id)) item.classList.add("is-next");
    if (index === 0) item.classList.add("list-top");

    const row = document.createElement("div");
    row.className = "task-main";

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = false;
    checkbox.setAttribute("aria-label", `Complete ${task.title}`);
    checkbox.addEventListener("change", () => toggleTaskComplete(task.id));

    const title = document.createElement("span");
    title.className = "task-title";
    title.textContent = task.title;

    const nextIndicator = document.createElement("span");
    nextIndicator.className = "next-indicator";
    nextIndicator.textContent = "NEXT";

    row.append(checkbox, title, nextIndicator);

    const date = document.createElement("div");
    date.className = "task-date";
    date.textContent = dateInfo.label;

    const details = document.createElement("div");
    details.className = "task-time-details";

    const estimatedLabel = document.createElement("span");
    estimatedLabel.textContent = `Estimated: ${formatDuration(estimated)}`;

    const workedLabel = document.createElement("span");
    workedLabel.textContent = `Worked: ${formatDuration(worked)}`;

    details.append(estimatedLabel, workedLabel);

    const track = document.createElement("div");
    track.className = "task-work-track";

    const fill = document.createElement("div");
    fill.className = "task-work-fill";
    fill.style.width = `${workPercent}%`;

    track.append(fill);
    item.append(row, date, details, track);
    list.append(item);
  });

  if (!active.length) {
    const empty = document.createElement("div");
    empty.className = "empty-tasks";
    empty.textContent = "All tasks completed.";
    list.append(empty);
  }

  animateCardMotion(list, previousTops);
}

// =========================================
// VIEW ALL TASKS + PINNING
// =========================================

function isTaskPinned(taskId) {
  return pinnedReminders.some(pin => pin.type === "task" && String(pin.id) === String(taskId));
}

function toggleTaskPin(taskId) {
  if (isTaskPinned(taskId)) {
    pinnedReminders = pinnedReminders.filter(
      pin => !(pin.type === "task" && String(pin.id) === String(taskId))
    );
  } else {
    if (pinnedReminders.length >= 5) return;
    const task = tasks.find(item => String(item.id) === String(taskId));
    if (!task) return;

    pinnedReminders.push({
      type: "task",
      id: task.id,
      title: task.title,
      dueAt: task.dueAt
    });
  }

  saveStoredArray(STORAGE_KEYS.pinnedReminders, pinnedReminders);
  renderPinnedReminders();
  renderAllTasks();
}

function renderAllTasks() {
  const list = document.getElementById("all-task-list");
  if (!list) return;

  list.innerHTML = "";

  const sortedTasks = [...tasks].sort((a, b) => a.dueAt - b.dueAt);

  sortedTasks.forEach(task => {
    const dateInfo = getTaskDateInfo(task);
    const row = document.createElement("div");
    row.className = "all-task-row";

    if (!isTaskComplete(task) && dateInfo.daysAway === 0) {
      row.classList.add("currently-visible");
    }

    const info = document.createElement("div");
    info.className = "all-task-info";

    const title = document.createElement("strong");
    title.textContent = task.title;

    const due = document.createElement("span");
    due.textContent = dateInfo.label;

    const status = document.createElement("span");
    status.className = "task-list-status";

    if (isTaskComplete(task)) status.textContent = "COMPLETED";
    else if (isUpNext("task", task.id)) status.textContent = "TRUE UP NEXT";
    else status.textContent = "ACTIVE";

    info.append(title, due, status);

    const pinButton = document.createElement("button");
    pinButton.className = "pin-button";
    const alreadyPinned = isTaskPinned(task.id);
    pinButton.textContent = alreadyPinned ? "Unpin" : "Pin";
    if (alreadyPinned) pinButton.classList.add("pinned");
    pinButton.disabled = !alreadyPinned && pinnedReminders.length >= 5;
    if (pinButton.disabled) pinButton.title = "Unpin a reminder before adding another";
    pinButton.addEventListener("click", () => toggleTaskPin(task.id));

    row.append(info, pinButton);
    list.append(row);
  });

  if (!tasks.length) {
    const empty = document.createElement("div");
    empty.className = "empty-tasks";
    empty.textContent = "No tasks available.";
    list.append(empty);
  }
}

function openTaskModal() {
  const modal = document.getElementById("task-modal");
  if (!modal) return;

  renderAllTasks();
  modal.classList.remove("hidden", "closing");
}

function closeTaskModal() {
  const modal = document.getElementById("task-modal");
  if (!modal || modal.classList.contains("hidden")) return;

  modal.classList.add("closing");
  setTimeout(() => {
    modal.classList.add("hidden");
    modal.classList.remove("closing");
  }, 180);
}

// =========================================
// HABITS
// =========================================

function renderHabits() {
  const list = document.getElementById("habit-list");
  const count = document.getElementById("habit-count");

  if (!list || !count) return;

  const activeHabits = habits.filter(habit => !isHabitComplete(habit));
  count.textContent = `${activeHabits.length} remaining`;

  const habitSignature = JSON.stringify([
    habits.map(h => [h.id, h.title, h.daysAway, h.cadence, h.detail, isUpNext("habit", h.id)]),
    completedHabits
  ]);
  if (habitSignature === lastHabitSignature && list.children.length) return;
  lastHabitSignature = habitSignature;

  const previousTops = captureCardPositions(list);
  list.innerHTML = "";

  activeHabits.forEach((habit, index) => {
    const card = document.createElement("div");
    const habitDaysAway = Number.isFinite(habit.daysAway) ? habit.daysAway : 0;
    const habitPriority = getDayColorClass(habitDaysAway);
    card.className = `habit-card ${habitPriority}`;
    card.dataset.habitId = habit.id;
    card.dataset.key = habit.id;

    if (isUpNext("habit", habit.id)) card.classList.add("is-next");
    if (index === 0) card.classList.add("list-top");

    const row = document.createElement("div");
    row.className = "habit-row";

    const title = document.createElement("span");
    title.className = "habit-title";
    title.textContent = habit.title;

    const indicator = document.createElement("span");
    indicator.className = "next-indicator";
    indicator.textContent = "NEXT";

    row.append(title, indicator);

    const detail = document.createElement("div");
    detail.className = "habit-time";
    const dayLabel = habitDaysAway === 0 ? "Today" :
      habitDaysAway === 1 ? "Tomorrow" :
      habitDaysAway > 1 ? new Date(Date.now() + habitDaysAway * 86400000).toLocaleDateString("en-US", { weekday: "long" }) :
      "Overdue";
    const cadence = habit.cadence || habit.detail || "Daily";
    detail.textContent = `${dayLabel} · ${cadence}`;

    const completeButton = document.createElement("button");
    completeButton.className = "habit-complete";
    completeButton.textContent = "Mark complete";
    completeButton.addEventListener("click", () => {
      toggleHabitComplete(habit.id);
    });

    card.append(row, detail, completeButton);
    list.append(card);
  });

  if (!activeHabits.length) {
    const empty = document.createElement("div");
    empty.className = "empty-tasks";
    empty.textContent = "All habits completed.";
    list.append(empty);
  }

  animateCardMotion(list, previousTops);
}

// =========================================
// PINNED REMINDERS
// =========================================

function renderPinnedReminders() {
  const list = document.getElementById("pinned-list");
  if (!list) return;

  list.innerHTML = "";

  if (!pinnedReminders.length) {
    const empty = document.createElement("div");
    empty.className = "empty-pins";
    empty.textContent = "No pinned reminders";
    list.append(empty);
    return;
  }

  pinnedReminders.forEach(pin => {
    const card = document.createElement("div");
    let pinClass = "later";
    if (pin.dueAt) {
      const startOfToday = getDashboardTime();
      startOfToday.setHours(0, 0, 0, 0);
      const dueDay = new Date(pin.dueAt);
      dueDay.setHours(0, 0, 0, 0);
      pinClass = getWeekColorClass(Math.round((dueDay - startOfToday) / 86400000));
    }
    card.className = `pinned-card ${pinClass}`;

    const title = document.createElement("span");
    title.textContent = pin.title || "Pinned reminder";

    const date = document.createElement("span");
    if (pin.dueAt) {
      const due = new Date(pin.dueAt);
      date.textContent = due.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric"
      });
    } else {
      date.textContent = "";
    }

    card.append(title, date);
    list.append(card);
  });
}

// =========================================
// TRUE UP NEXT
// =========================================

// Events the person asked to skip with the play button (this session).
const dismissedEventIds = new Set();

// Up Next is the calendar event we are inside of (until 75% of it has
// passed), or the next event on the calendar, as long as nothing else
// (a task or habit block) is scheduled before it.
function getEventUpNext() {
  const now = getDashboardTime();
  const hour = now.getHours() + now.getMinutes() / 60 + now.getSeconds() / 3600;

  const items = timedEvents().filter(event => {
    if ((event.dayOffset || 0) !== 0 || event.end <= hour) return false;
    if (event.managed && (event.kind || "event") === "event") return false;
    if (dismissedEventIds.has(String(event.id))) return false;
    if (event.start <= hour && (hour - event.start) / (event.end - event.start) >= 0.75) return false;
    return true;
  });
  if (!items.length) return null;

  const current = items
    .filter(event => event.start <= hour)
    .sort((a, b) => (a.end - a.start) - (b.end - b.start));
  const upcoming = items
    .filter(event => event.start > hour)
    .sort((a, b) => a.start - b.start);

  const first = current[0] || upcoming[0];
  return (first.kind || "event") === "event" ? { type: "event", item: first } : null;
}

// Reclaim's own signals win over everything else: first a task that is
// started (in progress) in Reclaim, then a task marked Up Next in Reclaim.
function getReclaimPriorityTask() {
  const open = tasks
    .filter(task => !isTaskComplete(task))
    .sort((a, b) => (a.rank ?? Infinity) - (b.rank ?? Infinity));

  const active = open.find(task => task.active);
  if (active) return { type: "task", item: active };

  const onDeck = open.find(task => task.onDeck);
  return onDeck ? { type: "task", item: onDeck } : null;
}

function getTrueNextItem() {
  if (connectedMode) {
    const priorityTask = getReclaimPriorityTask();
    if (priorityTask) return priorityTask;
    const eventNext = getEventUpNext();
    if (eventNext) return eventNext;
    const queued = getQueueNextItem();
    if (queued) return queued;
    return getNextWorkItemAfterCurrent();
  }

  const event = timedEvents()
    .filter(item => item.trueNext)
    .sort((a, b) => a.start - b.start)[0];

  const work = getNextWorkItemAfterCurrent();
  if (event) {
    const now = getDashboardTime();
    const currentHour = now.getHours() + now.getMinutes() / 60;
    const eventProgress = Number(event.progress) || 0;
    if (event.end > currentHour && eventProgress < 75) {
      return { type: "event", item: event };
    }
  }

  return work;
}

function renderTrueNext() {
  const panel = document.getElementById("true-next-panel");
  const name = document.getElementById("true-next-name");
  const detail = document.getElementById("true-next-detail");
  const nextEventPanel = document.getElementById("next-event-panel");
  if (!name || !detail) return;

  const next = getTrueNextItem();
  panel?.classList.toggle("is-event-next", next?.type === "event");
  if (nextEventPanel) nextEventPanel.classList.toggle("is-hidden", next?.type === "event");

  // The label reads IN PROGRESS while a task is started in Reclaim.
  const isActive = next?.type === "task" && Boolean(next.item.active);
  const label = panel?.querySelector(".widget-label");
  if (label) label.textContent = isActive ? "IN PROGRESS" : "UP NEXT";

  if (!next) {
    name.textContent = "Nothing queued";
    detail.textContent = "You're all caught up";
    return;
  }

  name.textContent = next.item.title;
  if (next.type === "task") {
    detail.textContent = `${isActive ? "In progress" : "Task"} · ${getTaskDateInfo(next.item).label}`;
  } else if (next.type === "habit") {
    detail.textContent = `Habit · ${next.item.cadence || "Daily"}`;
  } else {
    detail.textContent = `Event · ${formatHour(next.item.start)} – ${formatHour(next.item.end)}`;
  }

  document.querySelectorAll(".task.is-next, .habit-card.is-next").forEach(card => card.classList.remove("is-next"));
  if (next.type === "task") {
    document.querySelector(`.task[data-task-id="${next.item.id}"]`)?.classList.add("is-next");
  } else if (next.type === "habit") {
    document.querySelector(`.habit-card[data-habit-id="${next.item.id}"]`)?.classList.add("is-next");
  }
}

function refreshAfterUpNextChange() {
  lastTaskSignature = null;
  lastHabitSignature = null;
  lastCalendarSignature = null;
  renderTasks();
  renderHabits();
  renderTrueNext();
  renderNextEvent();
  renderCalendar();
}

const ACTIVE_WORK_KEY = "dailyview-active-work";

function getActiveWork() {
  try {
    return JSON.parse(localStorage.getItem(ACTIVE_WORK_KEY) || "null");
  } catch (error) {
    return null;
  }
}

function setActiveWork(work) {
  try {
    if (work) localStorage.setItem(ACTIVE_WORK_KEY, JSON.stringify(work));
    else localStorage.removeItem(ACTIVE_WORK_KEY);
  } catch (error) {
    console.warn("Could not save the active task.", error);
  }
}

async function startUpNextWork() {
  let next = getTrueNextItem();

  // Pressing play during an event skips it: move to the next task or habit.
  if (next?.type === "event") {
    dismissedEventIds.add(String(next.item.id));
    next = getNextWorkItemAfterCurrent();
    refreshAfterUpNextChange();
  }
  if (!next) return;

  try {
    const result = await DashboardServices.startWork({
      type: next.type,
      id: next.item.id,
      title: next.item.title,
      lineageId: next.item.lineageId,
      eventId: next.item.eventId
    });

    if (!result?.connected) {
      showWorkStatus("Demo mode · Reclaim not connected");
    } else if (result.ok === false) {
      showWorkStatus(result.message || "Reclaim could not start this item");
    } else {
      setActiveWork({ type: next.type, id: next.item.id, title: next.item.title });
      showWorkStatus(`Work started in Reclaim · ${next.item.title}`);
      refreshDashboardData();
    }
  } catch (error) {
    console.error("Could not start work.", error);
    showWorkStatus("Could not reach Reclaim");
  }
}

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

// After a stop, Reclaim takes a few seconds to move the task out of the
// current time. Keep re-syncing until the calendar no longer shows it
// happening now, so Up Next is judged from the updated calendar.
async function waitForCalendarToSettle(taskId) {
  const isHappeningNow = () => {
    const now = getDashboardTime();
    const hour = now.getHours() + now.getMinutes() / 60;
    return sampleEvents.some(event =>
      !event.allDay && (event.dayOffset || 0) === 0 && event.kind === "task" &&
      String(event.taskId) === String(taskId) && event.start <= hour && event.end > hour);
  };

  for (let attempt = 0; attempt < 10; attempt++) {
    await sleep(3000);
    while (dashboardRefreshBusy) await sleep(300);
    await refreshDashboardData();
    if (!isHappeningNow()) break;
  }
}

async function stopWork() {
  const active = getActiveWork();
  if (!active) {
    showWorkStatus("No task started from DailyView");
    return;
  }

  try {
    const result = await DashboardServices.stopWork(active);
    if (!result?.connected) {
      showWorkStatus("Demo mode · Reclaim not connected");
    } else if (result.ok === false) {
      showWorkStatus(result.message || "Reclaim could not stop this task");
    } else {
      setActiveWork(null);
      // Events skipped by pressing play become eligible again.
      dismissedEventIds.clear();
      showWorkStatus(`Stopped · ${active.title} · waiting for Reclaim to update the calendar…`);
      // Up Next is not re-judged until the calendar actually updates.
      await waitForCalendarToSettle(active.id);
      showWorkStatus(`Stopped · ${active.title}`);
    }
  } catch (error) {
    console.error("Could not stop work.", error);
    showWorkStatus("Could not reach Reclaim");
  }
}

// =========================================
// NEXT CALENDAR EVENT
// =========================================

function getNextCalendarEvent() {
  const now = getDashboardTime();
  const currentHour = now.getHours() + now.getMinutes() / 60;

  return timedEvents()
    .filter(event => (event.kind || "event") === "event" &&
      (event.dayOffset || 0) === 0 && event.end > currentHour)
    .sort((a, b) => a.start - b.start)[0] || null;
}

function renderNextEvent() {
  const name = document.getElementById("next-event-name");
  const time = document.getElementById("next-event-time");

  if (!name || !time) return;

  const nextEvent = getNextCalendarEvent();

  if (!nextEvent) {
    name.textContent = "No more events today";
    time.textContent = "Enjoy your free time";
    return;
  }

  name.textContent = nextEvent.title;
  time.textContent =
    `${formatHour(nextEvent.start)} – ${formatHour(nextEvent.end)}`;
}

// =========================================
// CALENDAR OVERLAP MANAGEMENT
// =========================================

function assignEventColumns(events) {
  const sorted = [...events].sort((a, b) =>
    a.start - b.start || b.end - a.end
  );

  const groups = [];
  let currentGroup = [];
  let groupEnd = -Infinity;

  sorted.forEach(event => {
    if (currentGroup.length && event.start > groupEnd) {
      groups.push(currentGroup);
      currentGroup = [];
      groupEnd = -Infinity;
    }

    currentGroup.push(event);
    groupEnd = Math.max(groupEnd, event.end);
  });

  if (currentGroup.length) groups.push(currentGroup);

  groups.forEach(group => {
    const laneEnds = [];

    group.forEach(event => {
      let lane = laneEnds.findIndex(end => end < event.start);

      if (lane === -1) {
        lane = laneEnds.length;
        laneEnds.push(event.end);
      } else {
        laneEnds[lane] = event.end;
      }

      event._lane = lane;
    });

    group.forEach(event => {
      event._totalLanes = laneEnds.length;
    });
  });

  return sorted;
}

// =========================================
// CALENDAR TIMELINE
// =========================================

let lastCalendarSignature = null;
let lastRenderedCalendarView = null;

function renderAllDayRow() {
  const row = document.getElementById("all-day-row");
  if (!row) return;

  const dayCount = calendarView === "week" ? 7 : calendarView === "two-day" ? 2 : 1;
  const today = getDashboardTime();
  const allDay = sampleEvents.filter(event =>
    event.allDay && (event.dayOffset || 0) >= 0 && (event.dayOffset || 0) < dayCount
  );

  row.innerHTML = "";
  row.style.gridTemplateColumns = `repeat(${dayCount}, minmax(0, 1fr))`;

  if (allDay.length) {
    const label = document.createElement("div");
    label.className = "all-day-label";
    label.textContent = "All day";
    row.append(label);
  }

  for (let dayIndex = 0; dayIndex < dayCount; dayIndex++) {
    const date = new Date(today);
    date.setDate(date.getDate() + dayIndex);

    const cell = document.createElement("div");
    cell.className = "all-day-cell";

    const dayLabel = document.createElement("div");
    dayLabel.className = "calendar-day-label";
    dayLabel.textContent = date.toLocaleDateString("en-US", {
      weekday: "short", month: "short", day: "numeric"
    });
    cell.append(dayLabel);

    allDay
      .filter(event => (event.dayOffset || 0) === dayIndex)
      .forEach(event => {
        const pill = document.createElement("div");
        pill.className = "all-day-event";
        pill.style.background = event.color;
        pill.textContent = event.title;
        pill.title = event.title;
        cell.append(pill);
      });
    row.append(cell);
  }
}

// The calendar block that gets the Up Next outline: the event itself, or
// the current/next scheduled block of the Up Next task or habit.
function findUpNextBlockId(next) {
  if (!next) return null;
  if (next.type === "event") return String(next.item.id);

  const now = getDashboardTime();
  const hour = now.getHours() + now.getMinutes() / 60;
  const matches = event => {
    if (event.allDay) return false;
    if (next.type === "task" && event.kind === "task") {
      if (String(event.taskId) === String(next.item.id)) return true;
      const linked = findMatchingTaskForEvent(event);
      return !!linked && String(linked.id) === String(next.item.id);
    }
    if (next.type === "habit" && event.kind === "habit") {
      return String(event.habitId) === String(next.item.id);
    }
    return false;
  };

  const candidates = sampleEvents
    .filter(matches)
    .filter(event => (event.dayOffset || 0) * 24 + event.end > hour)
    .sort((a, b) => ((a.dayOffset || 0) * 24 + a.start) - ((b.dayOffset || 0) * 24 + b.start));
  return candidates.length ? String(candidates[0].id) : null;
}

function renderCalendar() {
  const timeline = document.getElementById("timeline");
  const eventsLayer = document.getElementById("events");
  const calendarSection = document.querySelector(".calendar-section");
  if (!timeline || !eventsLayer) return;

  const upNextNow = getTrueNextItem();
  const calendarSignature = JSON.stringify([
    calendarView,
    timeline.clientHeight,
    timeline.clientWidth,
    sampleEvents,
    completedTasks,
    completedHabits,
    tasks.map(t => [t.id, t.dueAt, getTaskDateInfo(t).priorityClass]),
    habits.map(h => [h.id, h.daysAway]),
    upNextNow ? [upNextNow.type, upNextNow.item.id] : null,
    getDashboardTime().toDateString()
  ]);
  if (calendarSignature === lastCalendarSignature && eventsLayer.children.length) {
    updateCurrentTimeMarker();
    return;
  }
  const viewChanged = lastRenderedCalendarView !== null && lastRenderedCalendarView !== calendarView;
  lastCalendarSignature = calendarSignature;
  lastRenderedCalendarView = calendarView;

  if (viewChanged) calendarSection?.classList.add("view-changing");
  renderAllDayRow();
  timeline.querySelectorAll(".hour-label").forEach(label => label.remove());
  eventsLayer.innerHTML = "";

  const dayCount = calendarView === "week" ? 7 : calendarView === "two-day" ? 2 : 1;
  const today = getDashboardTime();
  const upNextBlockId = findUpNextBlockId(upNextNow);
  const visibleTimed = timedEvents().filter(event => {
    const off = event.dayOffset || 0;
    return off >= 0 && off < dayCount;
  });
  const firstEvent = Math.min(...visibleTimed.map(event => event.start), 7);
  const lastEvent = Math.max(...visibleTimed.map(event => event.end), 18);
  const startHour = Math.floor(firstEvent * 4) / 4;
  const endHour = Math.min(24, Math.ceil(lastEvent * 4) / 4);
  const visibleHours = Math.max(0.25, endHour - startHour);

  timeline.dataset.startHour = String(startHour);
  timeline.dataset.endHour = String(endHour);
  timeline.dataset.visibleHours = String(visibleHours);
  timeline.dataset.dayCount = String(dayCount);

  const topPadding = 14;
  const bottomPadding = 20;
  const usableHeight = Math.max(1, timeline.clientHeight - topPadding - bottomPadding);
  const yForTime = hour => topPadding + ((hour - startHour) / visibleHours) * usableHeight;

  for (let quarter = Math.ceil(startHour * 4); quarter <= Math.floor(endHour * 4); quarter++) {
    const hour = quarter / 4;
    const y = yForTime(hour);
    const line = document.createElement("div");
    line.className = quarter % 4 === 0 ? "calendar-hour-line" : "quarter-hour-line";
    line.style.top = `${y}px`;
    eventsLayer.append(line);

    if (quarter % 4 === 0) {
      const label = document.createElement("div");
      label.className = "hour-label";
      if (hour === startHour) label.classList.add("first-hour");
      label.style.top = `${y}px`;
      label.textContent = formatHour(hour);
      timeline.append(label);
    }
  }

  for (let dayIndex = 0; dayIndex < dayCount; dayIndex++) {
    const date = new Date(today);
    date.setDate(date.getDate() + dayIndex);

    if (dayIndex > 0) {
      const separator = document.createElement("div");
      separator.className = "calendar-day-separator";
      separator.style.left = `${dayIndex * (100 / dayCount)}%`;
      eventsLayer.append(separator);
    }

    const dayEvents = timedEvents()
      .filter(event => (event.dayOffset || 0) === dayIndex &&
        event.end > startHour && event.start < endHour)
      .map(event => ({
        ...event,
        visibleStart: Math.max(event.start, startHour),
        visibleEnd: Math.min(event.end, endHour)
      }));

    assignEventColumns(dayEvents).forEach(event => {
      const block = document.createElement("div");
      const linkedTask = event.kind === "task" ? findMatchingTaskForEvent(event) : null;
      block.className = `event ${event.kind === "task" ? "calendar-task" : ""} ${event.kind === "habit" ? "calendar-habit" : ""}`;

      if (upNextBlockId != null && String(event.id) === upNextBlockId) block.classList.add("is-next");

      const top = yForTime(event.visibleStart);
      const bottom = yForTime(event.visibleEnd);
      block.style.top = `${top + 3}px`;
      block.style.height = `${Math.max(25, bottom - top - 6)}px`;

      const dayWidth = 100 / dayCount;
      const laneWidth = dayWidth / event._totalLanes;
      block.style.width = `${laneWidth - 0.6}%`;
      block.style.left = `${dayIndex * dayWidth + event._lane * laneWidth + 0.3}%`;
      if (event.kind === "event" || !event.kind) block.style.background = event.color;

      let itemColor = event.color || "#8b95a3";
      if (event.kind === "task") {
        itemColor = linkedTask ? ITEM_COLORS[getTaskDateInfo(linkedTask).priorityClass] : ITEM_COLORS.later;
      } else if (event.kind === "habit") {
        const linkedHabit = habits.find(h => String(h.id) === String(event.habitId));
        if (linkedHabit) {
          const d = Number.isFinite(linkedHabit.daysAway) ? linkedHabit.daysAway : 0;
          itemColor = ITEM_COLORS[getDayColorClass(d)];
        }
      }
      block.style.setProperty("--item-color", itemColor);

      const title = document.createElement("div");
      title.className = "event-title";
      title.textContent = event.title;

      const time = document.createElement("div");
      time.className = "event-time";
      time.textContent = `${formatHour(event.start)} – ${formatHour(event.end)}`;

      // Week view: name only. 2-day view: name only for blocks of 45 min or less.
      const durationMinutes = (event.end - event.start) * 60;
      if (dayCount === 7 || (dayCount === 2 && durationMinutes <= 45)) block.append(title);
      else block.append(title, time);
      eventsLayer.append(block);
    });
  }

  const endLabel = document.createElement("div");
  endLabel.className = "hour-label last-hour";
  endLabel.style.top = `${yForTime(endHour)}px`;
  endLabel.textContent = endHour >= 24 ? "12 AM" : formatHour(endHour);
  timeline.append(endLabel);

  updateCurrentTimeMarker();
  requestAnimationFrame(() => calendarSection?.classList.remove("view-changing"));
}

// =========================================
// CURRENT TIME INDICATOR
// =========================================

function updateCurrentTimeMarker() {
  const eventsLayer = document.getElementById("events");
  const timeline = document.getElementById("timeline");

  if (!eventsLayer || !timeline) return;

  const startHour = Number(timeline.dataset.startHour);
  const endHour = Number(timeline.dataset.endHour);
  const visibleHours = Number(timeline.dataset.visibleHours);

  if (!visibleHours) return;

  const now = getDashboardTime();
  const currentHour = now.getHours() + now.getMinutes() / 60;

  let marker = document.getElementById("current-time-marker");

  if (currentHour < startHour || currentHour > endHour) {
    if (marker) marker.remove();
    return;
  }

  if (!marker) {
    marker = document.createElement("div");
    marker.id = "current-time-marker";
    marker.className = "current-time-marker";

    const arrow = document.createElement("span");
    arrow.className = "time-arrow";
    arrow.textContent = "▶";

    const label = document.createElement("span");
    label.className = "time-label";

    marker.append(arrow, label);
    eventsLayer.append(marker);
  }

  const topPadding = 34;
  const bottomPadding = 20;
  const usableHeight = Math.max(
    1,
    timeline.clientHeight - topPadding - bottomPadding
  );

  const position =
    (currentHour - startHour) / visibleHours * usableHeight;

  marker.style.top = `${topPadding + position}px`;
  marker.querySelector(".time-label").textContent = formatTime(now);
}

// =========================================
// SPOTIFY MINI PLAYER
// =========================================

const spotifyState = {
  configured: true,
  connected: false,
  track: null,
  fetchedAt: 0
};
let spotifyArtUrl = "";
let spotifyPollTimer = null;

function renderSpotify() {
  const widget = document.getElementById("spotify-widget");
  if (!widget) return;

  const art = document.getElementById("spotify-art");
  const title = document.getElementById("spotify-title");
  const artist = document.getElementById("spotify-artist");
  const connect = document.getElementById("spotify-connect");
  const info = widget.querySelector(".spotify-info");

  const track = spotifyState.track;
  const showTrack = spotifyState.connected && track;

  connect.classList.toggle("hidden", spotifyState.connected);
  info.classList.toggle("hidden", !spotifyState.connected);
  art.classList.toggle("hidden", !showTrack || !track.artUrl);
  widget.classList.toggle("is-paused", !!showTrack && !track.playing);

  if (!spotifyState.connected) {
    connect.textContent = spotifyState.configured ? "Connect Spotify" : "Spotify setup needed";
    connect.disabled = !spotifyState.configured;
    connect.title = spotifyState.configured
      ? "Log in to Spotify in your browser"
      : "Add your Spotify client ID in DailyView Settings (tray icon)";
    return;
  }

  title.textContent = showTrack ? track.title : "Nothing playing";
  artist.textContent = showTrack
    ? (track.playing ? track.artist : `Paused · ${track.artist}`)
    : "Spotify";

  if (showTrack && track.artUrl && track.artUrl !== spotifyArtUrl) {
    spotifyArtUrl = track.artUrl;
    art.src = track.artUrl;
  }
  updateSpotifyProgress();
}

function updateSpotifyProgress() {
  const fill = document.getElementById("spotify-progress-fill");
  const track = spotifyState.track;
  if (!fill) return;
  if (!spotifyState.connected || !track || !track.durationMs) {
    fill.style.width = "0%";
    return;
  }
  const elapsed = track.playing ? Date.now() - spotifyState.fetchedAt : 0;
  const progress = Math.min(track.durationMs, track.progressMs + elapsed);
  fill.style.width = `${(progress / track.durationMs) * 100}%`;
}

async function pollSpotify() {
  clearTimeout(spotifyPollTimer);
  let delay = 15000;

  try {
    if (window.dailyView?.spotifyNowPlaying) {
      const result = await window.dailyView.spotifyNowPlaying();
      spotifyState.configured = result.configured !== false;
      spotifyState.connected = !!result.connected;

      if (result.connected && !result.error) {
        spotifyState.track = result.track || null;
        spotifyState.fetchedAt = Date.now();
      }
      if (result.retryAfterMs) delay = Math.max(delay, result.retryAfterMs);
      else if (spotifyState.track?.playing) delay = 5000;
    }
  } catch (error) {
    console.warn("Spotify poll failed.", error);
  }

  renderSpotify();
  spotifyPollTimer = setTimeout(pollSpotify, delay);
}

async function connectSpotify() {
  const connect = document.getElementById("spotify-connect");
  if (connect) {
    connect.disabled = true;
    connect.textContent = "Waiting for browser…";
  }
  try {
    await window.dailyView?.spotifyConnect?.();
  } catch (error) {
    console.warn("Spotify connect failed.", error);
  }
  pollSpotify();
}

// =========================================
// TEST DATA RESET
// =========================================

const TEST_DATA_BASELINE = (() => {
  const nowMs = getDashboardTime().getTime();
  return {
    tasks: tasks.map(task => ({ ...task, dueOffsetMs: task.dueAt - nowMs })),
    habits: habits.map(habit => ({ ...habit, completed: false })),
    events: sampleEvents.map(event => ({ ...event }))
  };
})();

function resetTestData(clearPins = false) {
  const nowMs = getDashboardTime().getTime();

  const freshTasks = TEST_DATA_BASELINE.tasks.map(task => {
    const { dueOffsetMs, ...rest } = task;
    return { ...rest, dueAt: nowMs + dueOffsetMs };
  });
  tasks.splice(0, tasks.length, ...freshTasks);
  habits.splice(0, habits.length, ...TEST_DATA_BASELINE.habits.map(habit => ({ ...habit })));
  sampleEvents.splice(0, sampleEvents.length, ...TEST_DATA_BASELINE.events.map(event => ({ ...event })));

  completedTasks = [];
  completedHabits = [];
  saveCompletionState();

  if (clearPins) {
    pinnedReminders = [];
    saveStoredArray(STORAGE_KEYS.pinnedReminders, pinnedReminders);
  }

  reclaimQueue = null;
  setCalendarView("day");
  renderTasks();
  renderHabits();
  renderPinnedReminders();
  renderAllTasks();
  renderTrueNext();
  renderNextEvent();
  renderCalendar();
  console.info("[DailyView] Test tasks and habits restored.");
}

window.resetTestData = resetTestData;
document.addEventListener("keydown", event => {
  if (event.ctrlKey && event.shiftKey && event.key.toLowerCase() === "t") {
    event.preventDefault();
    resetTestData();
  }
});

// =========================================
// INITIALIZATION AND EVENT HANDLERS
// =========================================

// =========================================
// WEATHER (Open-Meteo: free, no account or key needed)
// =========================================

// Change these to your own location.
const WEATHER_LOCATION = { latitude: 37.23, longitude: -80.41 };
const WEATHER_REFRESH_MS = 15 * 60 * 1000;

// Open-Meteo weather codes -> short description and icon.
function describeWeather(code, isDay) {
  if (code === 0) return { text: "Clear", icon: isDay ? "☀" : "☾" };
  if (code === 1) return { text: "Mostly clear", icon: isDay ? "☀" : "☾" };
  if (code === 2) return { text: "Partly cloudy", icon: "⛅" };
  if (code === 3) return { text: "Overcast", icon: "☁" };
  if (code === 45 || code === 48) return { text: "Fog", icon: "☁" };
  if (code >= 51 && code <= 57) return { text: "Drizzle", icon: "☂" };
  if (code >= 61 && code <= 67) return { text: "Rain", icon: "☂" };
  if (code >= 71 && code <= 77) return { text: "Snow", icon: "❄" };
  if (code >= 80 && code <= 82) return { text: "Rain showers", icon: "☂" };
  if (code === 85 || code === 86) return { text: "Snow showers", icon: "❄" };
  if (code >= 95) return { text: "Thunderstorm", icon: "⚡" };
  return { text: "Unknown", icon: "☁" };
}

let weatherLoaded = false;

async function refreshWeather() {
  const icon = document.querySelector(".weather-icon");
  const temperature = document.querySelector(".temperature");
  const description = document.querySelector(".weather-description");
  if (!icon || !temperature || !description) return;

  try {
    const url = "https://api.open-meteo.com/v1/forecast" +
      `?latitude=${WEATHER_LOCATION.latitude}&longitude=${WEATHER_LOCATION.longitude}` +
      "&current=temperature_2m,weather_code,is_day" +
      "&daily=temperature_2m_max,temperature_2m_min" +
      "&temperature_unit=fahrenheit&timezone=auto&forecast_days=1";

    const response = await fetch(url);
    if (!response.ok) throw new Error(`Weather request failed (${response.status})`);
    const data = await response.json();

    const current = data.current;
    const { text, icon: glyph } = describeWeather(current.weather_code, current.is_day === 1);
    const high = Math.round(data.daily.temperature_2m_max[0]);
    const low = Math.round(data.daily.temperature_2m_min[0]);

    icon.textContent = glyph;
    temperature.textContent = `${Math.round(current.temperature_2m)}°`;
    description.textContent = `${text} · H ${high}° L ${low}°`;
    weatherLoaded = true;
  } catch (error) {
    console.warn("Weather refresh failed; keeping the last reading.", error);
    if (!weatherLoaded) description.textContent = "Weather unavailable";
  }
}

// ---------- Screen saver modes ----------
// The main process decides when to switch (5 minutes idle, or Ctrl+Alt+PageDown):
//   "watching"   - window hidden; the time screen is kept up so it is
//                  already covering the dashboard when the window appears
//   "transition" - time and date only; any input cancels (handled below and in main)
//   "saver"      - the full dashboard

const INPUT_GRACE_MS = 2500;     // ignore events while the window is appearing
const MOUSE_MOVE_THRESHOLD = 12; // pixels, so a settling mouse does not cancel

let screenSaverMode = "watching";
let transitionGraceUntil = 0;
let transitionMousePos = null;

function setTimeScreen(visible, instant = false) {
  const screen = document.getElementById("time-screen");
  if (!screen) return;
  screen.classList.toggle("instant", instant);
  screen.classList.toggle("is-visible", visible);
}

function handleScreenSaverMode(mode) {
  const previousMode = screenSaverMode;
  screenSaverMode = mode;

  if (mode === "transition") {
    transitionGraceUntil = Date.now() + INPUT_GRACE_MS;
    transitionMousePos = null;
    closeTaskModal();
    updateClock();
    setTimeScreen(true, true);
  } else if (mode === "saver") {
    // Timers may have been slow while hidden, so bring everything up to date.
    updateClock();
    lastTaskSignature = null;
    lastHabitSignature = null;
    lastCalendarSignature = null;
    renderTasks();
    renderHabits();
    renderPinnedReminders();
    renderTrueNext();
    renderNextEvent();
    renderCalendar();
    refreshDashboardData();
    // From the time screen it fades out; straight from hidden (tray) it is instant.
    setTimeScreen(false, previousMode === "watching");
  } else {
    closeTaskModal();
    setCalendarView("day");
    setTimeScreen(true, true);
  }
}

function reportTransitionInput(event) {
  if (screenSaverMode !== "transition") return;
  if (Date.now() < transitionGraceUntil) return;
  if (event.type === "keydown" && event.repeat) return;

  if (event.type === "mousemove") {
    if (!transitionMousePos) {
      transitionMousePos = { x: event.screenX, y: event.screenY };
      return;
    }
    const moved = Math.hypot(
      event.screenX - transitionMousePos.x,
      event.screenY - transitionMousePos.y
    );
    if (moved < MOUSE_MOVE_THRESHOLD) return;
  }

  window.dailyView?.screenSaverInput?.();
}

function initializeScreenSaver() {
  if (!window.dailyView?.onScreenSaverMode) {
    // Opened in a plain browser (no Electron): just show the dashboard.
    setTimeScreen(false, true);
    return;
  }

  window.dailyView.onScreenSaverMode(handleScreenSaverMode);
  window.dailyView.onRefreshRequest?.(() => {
    refreshDashboardData();
    pollSpotify();
  });
  ["mousemove", "mousedown", "keydown", "wheel", "touchstart"].forEach(name => {
    document.addEventListener(name, reportTransitionInput, { passive: true });
  });
}

function initializeDashboard() {
  initializeScreenSaver();
  refreshWeather();
  setInterval(refreshWeather, WEATHER_REFRESH_MS);
  updateClock();
  renderTasks();
  renderHabits();
  renderPinnedReminders();
  renderTrueNext();
  renderNextEvent();
  renderCalendar();
  refreshDashboardData();
  renderSpotify();
  pollSpotify();
  document.getElementById("spotify-connect")?.addEventListener("click", connectSpotify);
  document.getElementById("google-connect")?.addEventListener("click", async () => {
    const button = document.getElementById("google-connect");
    button.disabled = true;
    button.textContent = "Waiting for browser…";
    await DashboardServices.connectGoogle();
    button.disabled = false;
    button.textContent = "Connect Google Calendar";
    refreshDashboardData();
  });

  const viewAllButton = document.getElementById("view-all-tasks");
  const closeButton = document.getElementById("close-task-modal");
  const modal = document.getElementById("task-modal");
  const exitButton = document.getElementById("exit-screensaver");
  const playButton = document.getElementById("start-work-button");
  const calendarToggle = document.getElementById("calendar-view-toggle");

  if (exitButton) exitButton.addEventListener("click", () => DashboardServices.exitScreenSaver());
  if (playButton) playButton.addEventListener("click", startUpNextWork);
  document.getElementById("stop-work-button")?.addEventListener("click", stopWork);
  document.getElementById("open-reclaim")?.addEventListener("click", () => DashboardServices.openReclaim());
  document.getElementById("reset-habits")?.addEventListener("click", resetHabits);
  if (calendarToggle) calendarToggle.addEventListener("click", cycleCalendarView);

  ["pointerdown", "keydown", "mousemove"].forEach(eventName => {
    document.addEventListener(eventName, resetCalendarViewTimer, { passive: true });
  });
  resetCalendarViewTimer();

  if (viewAllButton) {
    viewAllButton.addEventListener("click", openTaskModal);
  }

  if (closeButton) {
    closeButton.addEventListener("click", closeTaskModal);
  }

  if (modal) {
    modal.addEventListener("click", event => {
      if (event.target === modal) closeTaskModal();
    });
  }

  document.addEventListener("keydown", event => {
    if (event.key === "Escape") closeTaskModal();
  });
}

initializeDashboard();

setInterval(() => {
  updateClock();
  updateCurrentTimeMarker();
  updateSpotifyProgress();
}, 1000);

setInterval(() => {
  renderCalendar();
  renderTasks();
  renderHabits();
  renderTrueNext();
  renderNextEvent();
  renderPinnedReminders();
}, 30000);

setInterval(refreshDashboardData, 60000);

window.addEventListener("resize", renderCalendar);
