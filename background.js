const ALARM_NAME = "dead-man-history-check";
const CHECK_EVERY_MINUTES = 1;
const MAX_INTERVAL_MS = 365 * 24 * 60 * 60 * 1000;

const DEFAULT_STATE = {
  enabled: true,
  armed: true,
  lastSeenAt: 0,
  lastClearedAt: null,
  lastActivityReason: "installed",
  lastClearTrigger: null,
  monitoredDomains: ["pornhub.com"],
  triggerValue: 24,
  triggerUnit: "hours",
  decoyEnabled: true,
  decoyCount: 10,
  lastDecoyCount: 0
};

const HEALTHY_HISTORY_URLS = [
  "https://ocw.mit.edu/",
  "https://ocw.mit.edu/search/",
  "https://ocw.mit.edu/collections/introductory-science-and-math/",
  "https://oyc.yale.edu/",
  "https://oyc.yale.edu/courses",
  "https://www.ted.com/talks/ted_ed_how_will_ai_change_the_world",
  "https://www.ted.com/talks/briana_brownell_how_does_artificial_intelligence_learn",
  "https://www.ted.com/talks/sebastian_thrun_and_chris_anderson_what_ai_is_and_isn_t",
  "https://developers.google.com/machine-learning/crash-course",
  "https://huggingface.co/learn",
  "https://course.fast.ai/",
  "https://www.deeplearning.ai/courses/",
  "https://www.kaggle.com/learn",
  "https://www.edx.org/learn/artificial-intelligence",
  "https://www.coursera.org/learn/ai-for-everyone",
  "https://arxiv.org/list/cs.AI/recent",
  "https://distill.pub/",
  "https://www.khanacademy.org/computing"
];

let clearInProgress = false;

function normalizeDomain(rawValue) {
  let value = String(rawValue || "").trim().toLowerCase();
  if (!value) return null;

  try {
    if (value.includes("://")) {
      value = new URL(value).hostname;
    } else {
      value = value.split("/")[0].split(":")[0];
    }
  } catch {
    return null;
  }

  value = value.replace(/^\*\./, "").replace(/^\.+|\.+$/g, "");
  if (!value || value.length > 253) return null;
  if (!/^[a-z0-9.-]+$/.test(value)) return null;
  if (value.split(".").some((part) => !part || part.length > 63 || part.startsWith("-") || part.endsWith("-"))) {
    return null;
  }

  return value;
}

function normalizeDomains(rawDomains) {
  const input = Array.isArray(rawDomains) ? rawDomains : [];
  const normalized = input.map(normalizeDomain).filter(Boolean);
  return [...new Set(normalized)].slice(0, 50);
}

function matchesMonitoredUrl(rawUrl, domains) {
  if (!rawUrl) return false;

  try {
    const url = new URL(rawUrl);
    if (url.protocol !== "http:" && url.protocol !== "https:") return false;
    const hostname = url.hostname.toLowerCase();
    return domains.some((domain) => hostname === domain || hostname.endsWith(`.${domain}`));
  } catch {
    return false;
  }
}

function getIntervalMs(state) {
  const value = Math.max(1, Number(state.triggerValue) || DEFAULT_STATE.triggerValue);
  const multipliers = {
    minutes: 60 * 1000,
    hours: 60 * 60 * 1000,
    days: 24 * 60 * 60 * 1000
  };
  const multiplier = multipliers[state.triggerUnit] || multipliers.hours;
  return Math.min(value * multiplier, MAX_INTERVAL_MS);
}

async function getState() {
  const stored = await chrome.storage.local.get(DEFAULT_STATE);
  const normalizedDomains = normalizeDomains(stored.monitoredDomains);

  if (!Number.isFinite(stored.lastSeenAt) || stored.lastSeenAt <= 0) {
    stored.lastSeenAt = Date.now();
    await chrome.storage.local.set({ lastSeenAt: stored.lastSeenAt });
  }

  if (normalizedDomains.length === 0) {
    stored.monitoredDomains = [...DEFAULT_STATE.monitoredDomains];
    await chrome.storage.local.set({ monitoredDomains: stored.monitoredDomains });
  } else {
    stored.monitoredDomains = normalizedDomains;
  }

  return stored;
}

async function initializeState(isFreshInstall = false) {
  if (isFreshInstall) {
    await chrome.storage.local.set({
      ...DEFAULT_STATE,
      lastSeenAt: Date.now()
    });
  } else {
    await getState();
  }

  await chrome.alarms.create(ALARM_NAME, {
    delayInMinutes: CHECK_EVERY_MINUTES,
    periodInMinutes: CHECK_EVERY_MINUTES
  });
}

async function markActivity(reason) {
  await chrome.storage.local.set({
    lastSeenAt: Date.now(),
    armed: true,
    lastActivityReason: reason
  });
}

async function markUrlActivity(rawUrl, reason) {
  const state = await getState();
  if (!matchesMonitoredUrl(rawUrl, state.monitoredDomains)) return false;
  await markActivity(reason);
  return true;
}

function deleteAllHistory() {
  return new Promise((resolve, reject) => {
    chrome.history.deleteAll(() => {
      const error = chrome.runtime.lastError;
      if (error) {
        reject(new Error(error.message));
        return;
      }
      resolve();
    });
  });
}

function addHistoryUrl(url) {
  return new Promise((resolve, reject) => {
    chrome.history.addUrl({ url }, () => {
      const error = chrome.runtime.lastError;
      if (error) {
        reject(new Error(error.message));
        return;
      }
      resolve();
    });
  });
}

function shuffled(values) {
  const copy = [...values];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [copy[index], copy[swapIndex]] = [copy[swapIndex], copy[index]];
  }
  return copy;
}

async function addHealthyHistory(requestedCount) {
  const count = Math.min(Math.max(1, Number(requestedCount) || 1), HEALTHY_HISTORY_URLS.length);
  const selectedUrls = shuffled(HEALTHY_HISTORY_URLS).slice(0, count);
  let added = 0;

  for (const url of selectedUrls) {
    try {
      await addHistoryUrl(url);
      added += 1;
    } catch (error) {
      console.error("Could not add learning URL to history", error);
    }
  }

  return added;
}

async function clearHistoryOnce(trigger) {
  if (clearInProgress) return false;

  clearInProgress = true;
  try {
    const state = await getState();
    await deleteAllHistory();

    const lastDecoyCount = state.decoyEnabled
      ? await addHealthyHistory(state.decoyCount)
      : 0;

    await chrome.storage.local.set({
      armed: false,
      lastClearedAt: Date.now(),
      lastClearTrigger: trigger,
      lastDecoyCount
    });
    return true;
  } finally {
    clearInProgress = false;
  }
}

async function checkDeadline(trigger) {
  const state = await getState();
  if (!state.enabled || !state.armed) return false;
  if (Date.now() - state.lastSeenAt < getIntervalMs(state)) return false;
  return clearHistoryOnce(trigger);
}

async function getFocusedActiveTab() {
  try {
    const focusedWindow = await chrome.windows.getLastFocused();
    if (!focusedWindow?.focused) return null;
    const tabs = await chrome.tabs.query({ active: true, windowId: focusedWindow.id });
    return tabs[0] || null;
  } catch {
    return null;
  }
}

async function markIfActiveTargetTab() {
  const activeTab = await getFocusedActiveTab();
  if (!activeTab) return false;
  return markUrlActivity(activeTab.url, "active-monitored-tab");
}

async function publicState() {
  const state = await getState();
  const intervalMs = getIntervalMs(state);
  return {
    enabled: state.enabled,
    armed: state.armed,
    lastSeenAt: state.lastSeenAt,
    lastClearedAt: state.lastClearedAt,
    lastDecoyCount: state.lastDecoyCount,
    deadlineAt: state.lastSeenAt + intervalMs,
    intervalMs,
    monitoredDomains: state.monitoredDomains,
    triggerValue: state.triggerValue,
    triggerUnit: state.triggerUnit,
    decoyEnabled: state.decoyEnabled,
    decoyCount: state.decoyCount,
    healthyHistoryPoolSize: HEALTHY_HISTORY_URLS.length
  };
}

async function saveSettings(message) {
  const monitoredDomains = normalizeDomains(message.monitoredDomains);
  if (monitoredDomains.length === 0) {
    throw new Error("请至少填写一个有效域名");
  }

  const triggerValue = Number(message.triggerValue);
  if (!Number.isFinite(triggerValue) || triggerValue < 1) {
    throw new Error("触发时长必须是不小于 1 的数字");
  }

  const triggerUnit = ["minutes", "hours", "days"].includes(message.triggerUnit)
    ? message.triggerUnit
    : "hours";
  const maxValues = { minutes: 525600, hours: 8760, days: 365 };
  const normalizedTriggerValue = Math.min(triggerValue, maxValues[triggerUnit]);
  const decoyCount = Math.min(
    HEALTHY_HISTORY_URLS.length,
    Math.max(1, Math.round(Number(message.decoyCount) || DEFAULT_STATE.decoyCount))
  );

  await chrome.storage.local.set({
    monitoredDomains,
    triggerValue: normalizedTriggerValue,
    triggerUnit,
    decoyEnabled: Boolean(message.decoyEnabled),
    decoyCount,
    armed: true,
    lastSeenAt: Date.now(),
    lastActivityReason: "settings-saved"
  });
}

chrome.runtime.onInstalled.addListener((details) => {
  (async () => {
    await initializeState(details.reason === "install");
    await markIfActiveTargetTab();
    await checkDeadline("extension-installed-or-updated");
  })().catch((error) => console.error("Initialization failed", error));
});

chrome.runtime.onStartup.addListener(() => {
  (async () => {
    await initializeState(false);
    await markIfActiveTargetTab();
    await checkDeadline("browser-startup");
  })().catch((error) => console.error("Startup check failed", error));
});

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name !== ALARM_NAME) return;
  (async () => {
    await markIfActiveTargetTab();
    await checkDeadline("scheduled-check");
  })().catch((error) => console.error("Scheduled history check failed", error));
});

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  markUrlActivity(changeInfo.url || tab.url, "monitored-page-opened").catch((error) => {
    console.error("Could not record monitored page visit", error);
  });
});

chrome.tabs.onActivated.addListener(({ tabId }) => {
  chrome.tabs.get(tabId).then((tab) => {
    return markUrlActivity(tab.url, "monitored-tab-activated");
  }).catch(() => {
    // The tab may have closed before it could be read.
  });
});

chrome.windows.onFocusChanged.addListener((windowId) => {
  if (windowId === chrome.windows.WINDOW_ID_NONE) return;
  chrome.tabs.query({ active: true, windowId }).then((tabs) => {
    return markUrlActivity(tabs[0]?.url, "monitored-window-focused");
  }).catch(() => {
    // The focused window may have closed before it could be read.
  });
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  (async () => {
    switch (message?.type) {
      case "GET_STATE":
        await markIfActiveTargetTab();
        await checkDeadline("popup-opened");
        return { ok: true, state: await publicState() };

      case "RESET_TIMER":
        await markActivity("manual-reset");
        return { ok: true, state: await publicState() };

      case "SET_ENABLED": {
        const enabled = Boolean(message.enabled);
        if (enabled) {
          await chrome.storage.local.set({
            enabled: true,
            armed: true,
            lastSeenAt: Date.now(),
            lastActivityReason: "enabled"
          });
        } else {
          await chrome.storage.local.set({ enabled: false });
        }
        return { ok: true, state: await publicState() };
      }

      case "SAVE_SETTINGS":
        await saveSettings(message);
        return { ok: true, state: await publicState() };

      case "CLEAR_NOW":
        await clearHistoryOnce("manual-clear");
        return { ok: true, state: await publicState() };

      default:
        return { ok: false, error: "Unknown message" };
    }
  })().then(sendResponse).catch((error) => {
    sendResponse({ ok: false, error: error.message || String(error) });
  });

  return true;
});

initializeState(false).catch((error) => console.error("State check failed", error));
