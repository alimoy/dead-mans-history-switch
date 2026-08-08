const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

let now = 1_000_000;
let historyDeletes = 0;
const addedHistoryUrls = [];
const storage = {};
const listeners = {};

class FakeDate extends Date {
  static now() {
    return now;
  }
}

const event = (name) => ({
  addListener(listener) {
    listeners[name] = listener;
  }
});

const chrome = {
  storage: {
    local: {
      async get(defaults) {
        return { ...defaults, ...storage };
      },
      async set(values) {
        Object.assign(storage, values);
      }
    }
  },
  alarms: {
    async create() {},
    onAlarm: event("alarm")
  },
  tabs: {
    async query() {
      return [];
    },
    async get() {
      return {};
    },
    onUpdated: event("tabUpdated"),
    onActivated: event("tabActivated")
  },
  windows: {
    WINDOW_ID_NONE: -1,
    async getLastFocused() {
      return { id: 1, focused: false };
    },
    onFocusChanged: event("windowFocused")
  },
  history: {
    deleteAll(callback) {
      historyDeletes += 1;
      callback();
    },
    addUrl({ url }, callback) {
      addedHistoryUrls.push(url);
      callback();
    }
  },
  runtime: {
    lastError: null,
    onInstalled: event("installed"),
    onStartup: event("startup"),
    onMessage: event("message")
  }
};

const context = vm.createContext({
  chrome,
  console,
  Date: FakeDate,
  URL,
  Math,
  setTimeout,
  clearTimeout
});

const source = fs.readFileSync("background.js", "utf8");
vm.runInContext(source, context, { filename: "background.js" });

const flush = () => new Promise((resolve) => setImmediate(resolve));
const send = (message, sender = {}) => new Promise((resolve) => {
  listeners.message(message, sender, resolve);
});

(async () => {
  await flush();
  assert.equal(storage.lastSeenAt, now, "first run should start the timer");

  let response = await send({ type: "GET_STATE" });
  assert.equal(response.ok, true);
  assert.equal(Array.from(response.state.monitoredDomains).join(","), "pornhub.com");
  assert.equal(response.state.deadlineAt, now + 24 * 60 * 60 * 1000);

  now += 24 * 60 * 60 * 1000 - 1;
  listeners.alarm({ name: "dead-man-history-check" });
  await flush();
  assert.equal(historyDeletes, 0, "history must not clear before the deadline");

  now += 2;
  listeners.alarm({ name: "dead-man-history-check" });
  await flush();
  assert.equal(historyDeletes, 1, "history should clear after the deadline");
  assert.equal(addedHistoryUrls.length, 10, "default clear should add ten learning URLs");
  assert.equal(new Set(addedHistoryUrls).size, 10, "learning URLs should not repeat in one fill");
  assert.equal(storage.armed, false, "automatic clear should disarm the switch");
  assert.equal(storage.lastDecoyCount, 10);

  now += 24 * 60 * 60 * 1000;
  listeners.alarm({ name: "dead-man-history-check" });
  await flush();
  assert.equal(historyDeletes, 1, "disarmed switch must not clear repeatedly");

  const targetUrl = "https://www.pornhub.com/view_video.php?viewkey=test";
  listeners.tabUpdated(1, { url: targetUrl }, { url: targetUrl });
  await flush();
  assert.equal(storage.armed, true, "a monitored visit should rearm the switch");
  assert.equal(storage.lastSeenAt, now, "a monitored visit should reset the timer");

  const lastSeenBeforeUnrelatedPage = storage.lastSeenAt;
  now += 10_000;
  listeners.tabUpdated(2, { url: "https://example.com/" }, { url: "https://example.com/" });
  await flush();
  assert.equal(storage.lastSeenAt, lastSeenBeforeUnrelatedPage, "unrelated pages must not reset the timer");

  response = await send({
    type: "SAVE_SETTINGS",
    monitoredDomains: ["example.com", "不是域名"],
    triggerValue: 2,
    triggerUnit: "minutes",
    decoyEnabled: false,
    decoyCount: 5
  });
  assert.equal(response.ok, true);
  assert.equal(Array.from(response.state.monitoredDomains).join(","), "example.com");
  assert.equal(response.state.intervalMs, 2 * 60 * 1000);
  assert.equal(response.state.decoyEnabled, false);
  assert.equal(storage.lastSeenAt, now, "saving settings should restart the timer");

  now += 2 * 60 * 1000 + 1;
  listeners.alarm({ name: "dead-man-history-check" });
  await flush();
  assert.equal(historyDeletes, 2, "custom duration should control the next clear");
  assert.equal(addedHistoryUrls.length, 10, "disabled learning fill must not add URLs");
  assert.equal(storage.lastDecoyCount, 0);

  console.log("Configurable trigger and history-fill tests: OK");
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
