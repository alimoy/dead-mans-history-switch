const elements = {
  enabled: document.querySelector("#enabled"),
  statusCard: document.querySelector("#statusCard"),
  statusText: document.querySelector("#statusText"),
  countdown: document.querySelector("#countdown"),
  deadline: document.querySelector("#deadline"),
  lastSeen: document.querySelector("#lastSeen"),
  lastCleared: document.querySelector("#lastCleared"),
  lastDecoyCount: document.querySelector("#lastDecoyCount"),
  reset: document.querySelector("#reset"),
  domains: document.querySelector("#domains"),
  triggerValue: document.querySelector("#triggerValue"),
  triggerUnit: document.querySelector("#triggerUnit"),
  decoyEnabled: document.querySelector("#decoyEnabled"),
  decoyCount: document.querySelector("#decoyCount"),
  poolSize: document.querySelector("#poolSize"),
  saveSettings: document.querySelector("#saveSettings"),
  clearNow: document.querySelector("#clearNow"),
  notice: document.querySelector("#notice"),
  error: document.querySelector("#error")
};

let state = null;
let settingsHydrated = false;
let noticeTimer = null;
const previewMode = new URLSearchParams(window.location.search).has("preview");

const previewState = {
  enabled: true,
  armed: true,
  lastSeenAt: Date.now() - 2 * 60 * 60 * 1000,
  lastClearedAt: Date.now() - 3 * 24 * 60 * 60 * 1000,
  lastDecoyCount: 10,
  deadlineAt: Date.now() + 22 * 60 * 60 * 1000,
  intervalMs: 24 * 60 * 60 * 1000,
  monitoredDomains: ["pornhub.com"],
  triggerValue: 24,
  triggerUnit: "hours",
  decoyEnabled: true,
  decoyCount: 10,
  healthyHistoryPoolSize: 18
};

function sendMessage(message) {
  if (previewMode && !globalThis.chrome?.runtime?.sendMessage) {
    return Promise.resolve({ ok: true, state: previewState });
  }
  return chrome.runtime.sendMessage(message).then((response) => {
    if (!response?.ok) {
      throw new Error(response?.error || "扩展没有返回有效结果");
    }
    return response;
  });
}

function formatTime(timestamp, fallback = "—") {
  if (!timestamp) return fallback;
  return new Intl.DateTimeFormat("zh-CN", {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false
  }).format(new Date(timestamp));
}

function formatRemaining(milliseconds) {
  const totalSeconds = Math.max(0, Math.floor(milliseconds / 1000));
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const clock = [hours, minutes, seconds]
    .map((value) => String(value).padStart(2, "0"))
    .join(":");
  return days > 0 ? `${days}天 ${clock}` : clock;
}

function hydrateSettings() {
  if (!state || settingsHydrated) return;
  elements.domains.value = state.monitoredDomains.join("\n");
  elements.triggerValue.value = state.triggerValue;
  elements.triggerUnit.value = state.triggerUnit;
  elements.decoyEnabled.checked = state.decoyEnabled;
  elements.decoyCount.value = state.decoyCount;
  elements.decoyCount.max = state.healthyHistoryPoolSize;
  elements.poolSize.textContent = `最多 ${state.healthyHistoryPoolSize} 条`;
  settingsHydrated = true;
}

function render() {
  if (!state) return;

  hydrateSettings();
  elements.enabled.checked = state.enabled;
  elements.lastSeen.textContent = formatTime(state.lastSeenAt);
  elements.lastCleared.textContent = formatTime(state.lastClearedAt, "从未");
  elements.lastDecoyCount.textContent = `${state.lastDecoyCount || 0} 条`;
  elements.decoyCount.disabled = !elements.decoyEnabled.checked;
  elements.statusCard.className = "status-card";

  if (!state.enabled) {
    elements.statusCard.classList.add("disabled");
    elements.statusText.textContent = "自动清理已停用";
    elements.countdown.textContent = "已暂停";
    elements.deadline.textContent = "重新启用时会从当前设置重新计时";
    return;
  }

  if (!state.armed) {
    elements.statusCard.classList.add("disarmed");
    elements.statusText.textContent = "历史已清理 · 当前未布防";
    elements.countdown.textContent = "已完成";
    elements.deadline.textContent = "再次访问监控网站后会自动重新布防";
    return;
  }

  const remaining = state.deadlineAt - Date.now();
  elements.statusCard.classList.add("safe");
  elements.statusText.textContent = `已布防 · 监控 ${state.monitoredDomains.length} 个域名`;
  elements.countdown.textContent = formatRemaining(remaining);
  elements.deadline.textContent = `预计清理：${formatTime(state.deadlineAt)}`;
}

function clearMessages() {
  clearTimeout(noticeTimer);
  elements.notice.textContent = "";
  elements.notice.classList.remove("visible");
  elements.error.textContent = "";
  elements.error.classList.remove("visible");
}

function showNotice(message) {
  clearMessages();
  elements.notice.textContent = message;
  elements.notice.classList.add("visible");
  noticeTimer = setTimeout(() => elements.notice.classList.remove("visible"), 3500);
}

function showError(error) {
  clearMessages();
  elements.error.textContent = error.message || String(error);
  elements.error.classList.add("visible");
}

async function refresh() {
  clearMessages();
  const response = await sendMessage({ type: "GET_STATE" });
  state = response.state;
  render();
}

elements.reset.addEventListener("click", async () => {
  clearMessages();
  elements.reset.disabled = true;
  try {
    const response = await sendMessage({ type: "RESET_TIMER" });
    state = response.state;
    render();
    showNotice("计时器已从现在重新开始");
  } catch (error) {
    showError(error);
  } finally {
    elements.reset.disabled = false;
  }
});

elements.enabled.addEventListener("change", async () => {
  clearMessages();
  elements.enabled.disabled = true;
  try {
    const response = await sendMessage({
      type: "SET_ENABLED",
      enabled: elements.enabled.checked
    });
    state = response.state;
    render();
  } catch (error) {
    elements.enabled.checked = !elements.enabled.checked;
    showError(error);
  } finally {
    elements.enabled.disabled = false;
  }
});

elements.decoyEnabled.addEventListener("change", () => {
  elements.decoyCount.disabled = !elements.decoyEnabled.checked;
});

elements.saveSettings.addEventListener("click", async () => {
  clearMessages();
  elements.saveSettings.disabled = true;

  const monitoredDomains = elements.domains.value
    .split(/[\n,，]+/)
    .map((value) => value.trim())
    .filter(Boolean);

  try {
    const response = await sendMessage({
      type: "SAVE_SETTINGS",
      monitoredDomains,
      triggerValue: Number(elements.triggerValue.value),
      triggerUnit: elements.triggerUnit.value,
      decoyEnabled: elements.decoyEnabled.checked,
      decoyCount: Number(elements.decoyCount.value)
    });
    state = response.state;
    settingsHydrated = false;
    render();
    showNotice("触发条件已保存，并从现在重新计时");
  } catch (error) {
    showError(error);
  } finally {
    elements.saveSettings.disabled = false;
  }
});

elements.clearNow.addEventListener("click", async () => {
  const actionText = state?.decoyEnabled
    ? "清除全部浏览历史并填充学习记录"
    : "清除全部浏览历史";
  const confirmed = window.confirm(`确定立即${actionText}吗？删除操作无法撤销。`);
  if (!confirmed) return;

  clearMessages();
  elements.clearNow.disabled = true;
  try {
    const response = await sendMessage({ type: "CLEAR_NOW" });
    state = response.state;
    render();
    showNotice(`清理完成，已填充 ${state.lastDecoyCount || 0} 条学习记录`);
  } catch (error) {
    showError(error);
  } finally {
    elements.clearNow.disabled = false;
  }
});

setInterval(render, 1000);
refresh().catch(showError);
