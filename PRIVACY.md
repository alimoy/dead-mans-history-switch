# 隐私说明 / Privacy Policy

最后更新 / Last updated: 2026-08-08

## 中文

“历史记录死手开关”在本地浏览器扩展环境中运行。

### 扩展处理的数据

- 用户填写的监控域名；
- 用户选择的触发时长、时间单位、填充开关和填充数量；
- 最后一次监控网站活动时间；
- 上一次历史清理时间和填充数量；
- 当前标签页 URL，仅用于在本地判断是否匹配监控域名。

### 数据存储

设置和状态保存在 `chrome.storage.local`。扩展不包含服务器端组件，不会主动将这些数据发送给开发者或第三方。

### 浏览历史权限

扩展使用 `chrome.history.deleteAll` 删除当前浏览器配置文件的全部历史，并可使用 `chrome.history.addUrl` 添加内置学习资源 URL。扩展不会读取历史列表并上传、分析或出售这些数据。

### 网络访问

扩展自身不发起外部网络请求。填充学习记录时只调用浏览器历史 API，不会加载对应网页。

### 数据删除

用户可以停用或卸载扩展。卸载会移除扩展的本地设置，但无法恢复此前已经删除的浏览历史。用户也可以通过浏览器的扩展存储或配置文件管理功能清除本地状态。

### 变更

若未来增加联网、同步、账号或遥测功能，本说明和扩展权限将同步更新，并在发布说明中明确披露。

## English

History Dead Man's Switch runs locally inside the browser extension environment.

### Data processed

- Monitored domains entered by the user;
- trigger duration, time unit, fill toggle, and fill count;
- the last detected activity time on a monitored website;
- the previous clearing time and number of inserted learning URLs; and
- the current tab URL, used locally only to determine whether it matches a monitored domain.

### Data storage

Settings and state are stored in `chrome.storage.local`. The extension has no server-side component and does not intentionally transmit this information to the developer or a third party.

### Browsing-history permission

The extension uses `chrome.history.deleteAll` to remove all history in the current browser profile and can use `chrome.history.addUrl` to add built-in learning-resource URLs. It does not read and upload, analyze, or sell the browsing-history list.

### Network access

The extension does not initiate external network requests. Learning-history fill calls the browser history API without loading the corresponding pages.

### Data deletion

Users may disable or uninstall the extension. Uninstalling removes its local settings but cannot restore browsing history that was previously deleted. Local state can also be removed using browser extension-storage or profile-management controls.

### Changes

If network access, synchronization, accounts, or telemetry are introduced in the future, this policy and the declared extension permissions will be updated, and the change will be disclosed in release notes.
