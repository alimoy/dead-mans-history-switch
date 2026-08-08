# 青史留名器

[English](README_EN.md) · [隐私说明](PRIVACY.md) · [更新日志](CHANGELOG.md)

> 让浏览历史“青史留名”的本地 Chrome / Edge 扩展：当指定网站超过设定时间没有活动时，自动删除当前浏览器配置文件的全部历史记录，并可留下公开课、TED 与 AI 学习页面记录。

“青史留名器”取“青史留名”与“清理历史”的双关：它不是死亡检测器，而是一枚由你自己设置触发条件的浏览器隐私计时器。

![Manifest V3](https://img.shields.io/badge/Manifest-V3-4285F4?logo=googlechrome&logoColor=white)
![Chrome](https://img.shields.io/badge/Chrome-supported-34A853?logo=googlechrome&logoColor=white)
![Edge](https://img.shields.io/badge/Edge-supported-0078D7?logo=microsoftedge&logoColor=white)
![Privacy](https://img.shields.io/badge/data-local--only-7C3AED)
![License](https://img.shields.io/badge/license-MIT-black)

![扩展界面](assets/popup-preview.png)

## 重要提醒

该扩展包含不可撤销的浏览历史删除功能。请先阅读本页的“工作方式”和“限制”，建议先用单独的浏览器配置文件测试。

它不是真正的死亡检测器，也不能证明用户是否健在。它只是一个基于“最后一次访问指定网站的时间”的自动计时器。

## 功能

- 自定义一个或多个监控域名。
- 自定义超时时长，支持分钟、小时和天。
- 访问监控域名、切换到对应标签页，或让对应标签页保持在当前浏览器窗口前台时自动续期。
- 到期后清除当前浏览器配置文件的全部浏览历史。
- 清理后可随机填充 1–18 条学习类 URL。
- 填充内容涵盖大学公开课、TED、AI/机器学习课程和研究资源。
- 自动清理后解除布防，防止无人使用时反复删除；再次访问监控网站后重新布防。
- 提供暂停、手动续期、立即清理、倒计时和上次执行状态。
- 无服务端、无账号、无遥测，全部设置只存储在本地浏览器中。

## 工作流程

```mermaid
flowchart LR
    A[访问监控域名] --> B[重置计时并布防]
    B --> C{超过设定时长?}
    C -- 否 --> D[继续每分钟检查]
    D --> C
    C -- 是 --> E[删除全部浏览历史]
    E --> F{已开启学习记录填充?}
    F -- 是 --> G[随机写入学习 URL]
    F -- 否 --> H[解除布防]
    G --> H
    H --> A
```

默认设置为：监控 `pornhub.com`，连续 24 小时没有活动时触发，清理后填充 10 条学习记录。

## 安装

### 从源码加载

1. 下载本仓库并解压，或者执行：

   ```bash
   git clone https://github.com/alimoy/qingshi-liuming-qi.git
   ```

2. Chrome 打开 `chrome://extensions`；Microsoft Edge 打开 `edge://extensions`。
3. 开启右上角的“开发者模式”。
4. 点击“加载已解压的扩展程序”。
5. 选择包含 `manifest.json` 的项目根目录。
6. 固定扩展图标，打开弹窗完成设置。

浏览器会提示扩展可以读取标签页信息并读取和更改浏览历史。这些权限是识别监控域名、删除历史和填充学习记录所必需的。

### 升级

用新版本文件覆盖旧目录，然后在扩展管理页面点击该扩展的“重新加载”。升级会尽量保留本地设置；如果权限发生变化，浏览器可能再次要求确认。

## 设置触发条件

### 监控域名

每行填写一个域名，不要填写通配符。例如：

```text
example.com
private.example.org
```

`example.com` 会同时匹配 `example.com`、`www.example.com` 和其他子域名。也可以直接粘贴完整 URL，扩展保存时会提取其中的域名。最多保存 50 个域名。

### 超时时长

支持分钟、小时或天，最短 1 分钟，最长按 365 天处理。保存设置时会从当前时间重新开始计时，避免把时长调短后立即误删。

### 学习记录填充

可以关闭填充，或选择写入 1–18 条记录。内置资源包括：

| 类别 | 示例来源 |
| --- | --- |
| 大学公开课 | MIT OpenCourseWare、Open Yale Courses |
| 演讲 | TED、TED-Ed |
| AI 学习 | Google Machine Learning Crash Course、Hugging Face Learn、fast.ai、DeepLearning.AI |
| 实践课程 | Kaggle Learn、edX、Coursera、Khan Academy |
| 研究阅读 | arXiv、Distill |

扩展使用 `chrome.history.addUrl` 将 URL 写入浏览器历史，不会在后台打开或加载这些网站，因此不会播放视频、下载内容或向这些站点发送页面访问请求。

Chrome 只允许该 API 在“当前时间”添加 URL，并将其视为链接访问；扩展不能指定过去的访问时间，也不能为记录伪造网页标题。因此，填充记录会集中出现在清理时刻附近，标题有时可能只显示 URL。

## 权限说明

| 权限 | 用途 |
| --- | --- |
| `alarms` | 每分钟检查一次是否达到触发时间 |
| `history` | 使用 `deleteAll` 删除历史，并使用 `addUrl` 写入学习 URL |
| `storage` | 在本地保存设置、最后活动时间和执行状态 |
| `tabs` | 读取标签页 URL，以判断当前访问的域名是否属于监控列表 |

扩展没有配置任何外部 API，也不会上传浏览记录、监控域名或设置。详见[隐私说明](PRIVACY.md)。

## 清除范围

会清除：

- 当前 Chrome/Edge 配置文件的全部浏览历史。

不会清除：

- 书签；
- 已保存密码；
- Cookie 和网站本地数据；
- 已下载的文件；
- 其他浏览器、配置文件、电脑或手机上的记录；
- 网站账号自己保存的搜索、播放或活动记录。

无痕模式默认不受扩展控制。即使在扩展详情页允许无痕模式，不同浏览器对历史 API 的无痕行为也可能有所不同，请单独测试。

## 运行细节

- 扩展使用 Manifest V3 Service Worker，不需要常驻页面。
- 定时检查由 `chrome.alarms` 驱动，周期为一分钟。
- 浏览器关闭时不会执行后台任务；下次启动时会立即补做检查。
- 当浏览器窗口处于前台且监控网站是当前标签页时，定时检查会续期。
- 自动清理只执行一次并解除布防；重新访问监控域名后恢复布防。
- 停用总开关不会删除历史；重新启用后从当前时间计时。
- 卸载或停用扩展会让自动任务失效。

## 本地开发

项目不需要构建步骤或第三方运行依赖，直接加载源码即可。

```text
.
├── manifest.json      # Manifest V3 配置和权限
├── background.js      # 计时、域名匹配、历史清理和填充
├── popup.html         # 扩展弹窗结构
├── popup.css          # 弹窗样式
├── popup.js           # 设置交互和状态展示
├── assets/            # 文档图片
├── tests/             # Chrome API Mock 状态机测试
├── README.md          # 中文文档
├── README_EN.md       # English documentation
└── PRIVACY.md         # 双语隐私说明
```

基础校验：

```bash
npm run check
npm test
```

当前版本还使用一个 Chrome API Mock 测试触发状态机，覆盖默认 24 小时触发、自定义时长、自动解除/重新布防、学习记录数量以及关闭填充等场景。

## 常见问题

### 浏览器关闭 24 小时后会发生什么？

浏览器关闭期间扩展无法运行。下次启动浏览器时，如果已经超时，扩展会进行检查并执行清理。

### 打开监控网站但一直不切换标签页，会不会误触发？

只要该网站仍是当前前台浏览器窗口的活动标签页，每分钟检查时都会续期。

### 能否感知其他设备上的访问？

不能。所有状态仅存在当前浏览器配置文件中。

### 能否伪造几天前的历史记录和网页标题？

不能。Chrome 的扩展历史 API 只接受 URL，并在当前时间创建记录。

### 能否恢复被删除的历史？

扩展本身不能恢复。若浏览器同步、系统备份或网站账号保留了其他副本，是否仍可找回取决于相应服务。

## 安全与责任

这是一个会永久删除本地数据的实验性工具。使用前请确认：

- 你理解触发条件；
- 你不依赖浏览历史恢复工作资料；
- 你已经在独立浏览器配置文件中测试；
- 你愿意承担自动清理造成的数据损失风险。

如果发现安全问题，请不要在公开 Issue 中披露敏感细节，参见 [SECURITY.md](SECURITY.md)。

## 许可证

[MIT License](LICENSE)
