const { fetchReclaimData, completeTask, completeHabit } = require("./reclaim");

async function getDashboardData(options = {}) {
  const reclaim = await fetchReclaimData(options);
  const events = reclaim.events || [];

  return {
    source: reclaim.configured ? "reclaim" : "demo",
    configured: reclaim.configured,
    syncedAt: Date.now(),
    tasks: reclaim.tasks || [],
    habits: reclaim.habits || [],
    events,
    statusText: reclaim.configured
      ? `Reclaim OK - ${events.length} events`
      : "Demo mode (add apiKey to reclaim-config.json)",
    error: reclaim.error || null
  };
}

module.exports = {
  getDashboardData,
  syncDashboardState: getDashboardData,
  completeTask,
  completeHabit
};