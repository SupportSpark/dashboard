# NetBird Dashboard · 简体中文本地化

面向自托管 NetBird 的社区中文仪表盘。

本仓库基于官方 [`netbirdio/dashboard`](https://github.com/netbirdio/dashboard)，在 `i18n-zh` 分支上增加简体中文界面，同时完整保留英文界面和上游功能。它不是 NetBird 官方发行版，也不修改 NetBird 服务端。

## 特性

- **中英双语**：可在右上角语言菜单或「设置 → 语言」切换，选择会持久化到浏览器。
- **无需改服务端**：只替换 dashboard 容器，`netbird-server`、Traefik、ACME 保持原样。
- **预构建镜像**：支持 `linux/amd64` 和 `linux/arm64`，无需本地编译。
- **跟随上游**：保留上游逻辑、功能与修复，本地化层只增加翻译接线和文案目录。
- **零中断部署**：附带经过实际验证的容器切换脚本，避免升级时出现短暂 404/502。
- **自动质量门禁**：CI 检查中英文目录一致性、翻译 key、消息渲染、依赖完整性并构建镜像。

## 快速信息

| 项目         | 值                                                              |
| ------------ | --------------------------------------------------------------- |
| 官方上游     | [`netbirdio/dashboard`](https://github.com/netbirdio/dashboard) |
| 默认分支     | `i18n-zh`                                                       |
| 上游镜像分支 | `main`（内容与上游保持一致）                                    |
| 中文镜像     | `ghcr.io/supportspark/dashboard:zh-latest`                      |
| 支持架构     | `linux/amd64`、`linux/arm64`                                    |
| 技术栈       | Next.js 16 · React 19 · Tailwind CSS 4 · next-intl              |
| 许可证       | AGPL-3.0                                                        |

## 部署

### 前置条件

服务器上已经有一套可运行的官方 NetBird 自托管环境，通常位于 `/opt/netbird`，并包含：

```text
/opt/netbird/docker-compose.yml
/opt/netbird/dashboard.env
```

中文镜像复用现有 `dashboard.env`，不需要修改 API 地址、OIDC 或证书配置。

### 首次安装

```bash
cd /opt/netbird

curl -fsSLO \
  https://raw.githubusercontent.com/SupportSpark/dashboard/i18n-zh/docker-compose.i18n.yml

docker compose \
  -f docker-compose.yml \
  -f docker-compose.i18n.yml \
  pull dashboard

docker compose \
  -f docker-compose.yml \
  -f docker-compose.i18n.yml \
  up -d dashboard
```

打开管理面板后，在右上角选择「中文」。

`docker-compose.i18n.yml` 只覆盖 `dashboard` 服务，并增加 Traefik 重试、主动健康检查和容器健康检查。

### 零中断升级

普通 `docker compose up -d dashboard` 会先停止旧容器，再启动新容器，期间可能短暂没有可用后端。升级建议使用仓库中的零中断脚本：

```bash
cd /opt/netbird

curl -fsSLO \
  https://raw.githubusercontent.com/SupportSpark/dashboard/i18n-zh/tools/zero-downtime-deploy.sh

chmod +x zero-downtime-deploy.sh

DEPLOY_URL=https://dashboard.example.com/peers \
  ./zero-downtime-deploy.sh
```

把 `https://dashboard.example.com/peers` 替换为你的实际管理地址。脚本会：

1. 拉取新镜像并确认版本；
2. 用旧容器的网络、环境变量和 Traefik label 启动临时备用容器；
3. 通过 Compose 重建正式容器；
4. 确认新容器健康且公共路由持续返回 200；
5. 等待 Traefik 完成切换后移除临时容器。

重复执行是安全的；如果目标版本已经运行，脚本会直接退出。

### 回滚到官方英文版

```bash
cd /opt/netbird
docker compose up -d dashboard
```

这条命令只使用主 `docker-compose.yml`。如果你的主 Compose 文件中的 dashboard 镜像已被修改，请先恢复为官方镜像。

### GHCR 拉取缓慢

Docker 支持断点续传，可以重试：

```bash
for i in 1 2 3 4 5; do
  docker pull ghcr.io/supportspark/dashboard:zh-latest && break
  sleep 5
done
```

也可以在可快速访问 GHCR 的机器上导出镜像：

```bash
# 有能力拉取镜像的机器
docker pull --platform linux/amd64 \
  ghcr.io/supportspark/dashboard:zh-latest
docker save ghcr.io/supportspark/dashboard:zh-latest \
  | gzip > dashboard-zh.tar.gz

# 目标服务器
gunzip -c dashboard-zh.tar.gz | docker load
```

导入后继续执行零中断升级脚本即可。

## 配置

### 服务器配置

容器读取现有的 `dashboard.env`。关键变量包括：

```dotenv
NETBIRD_MGMT_API_ENDPOINT=https://netbird.example.com
AUTH_AUTHORITY=https://netbird.example.com/oauth2
AUTH_CLIENT_ID=netbird-dashboard
```

不要提交真实的 `dashboard.env`、客户端密钥或证书私钥。

### 语言选择

语言解析顺序为：

```text
NEXT_LOCALE cookie -> 浏览器语言 -> 默认语言（en）
```

中文选择会保存一年。清除 `NEXT_LOCALE` cookie 或切换浏览器语言后刷新页面，即可重新触发自动检测。

## 本地开发

需要 Node.js 24 或更高版本。

```bash
git clone https://github.com/SupportSpark/dashboard.git
cd dashboard
git checkout i18n-zh
npm ci
npm run dev
```

开发服务器位于 <http://localhost:3000>。

开发环境读取仓库根目录的 `.local-config.json`。可复制 `config.json` 后把占位符替换为实际值：

```bash
cp config.json .local-config.json
```

至少需要配置：

```json
{
  "apiOrigin": "https://netbird.example.com",
  "authAuthority": "https://netbird.example.com/oauth2",
  "authClientId": "netbird-dashboard",
  "redirectURI": "https://dashboard.example.com",
  "silentRedirectURI": "https://dashboard.example.com/silent-renew"
}
```

实际字段以仓库根目录的 `config.json` 为准。`.local-config.json` 已被 Git 忽略，不要提交任何密钥。

### 常用命令

| 命令                 | 作用                         |
| -------------------- | ---------------------------- |
| `npm run dev`        | 启动开发服务器               |
| `npm run build`      | 生产构建并静态导出到 `out/`  |
| `npx tsc --noEmit`   | TypeScript 类型检查          |
| `npm run test:unit`  | Vitest 单元测试              |
| `npm run test:i18n`  | 语言检测与持久化断言         |
| `npm run test:setup` | 启动 Playwright 所需测试环境 |
| `npm run test`       | Playwright 端到端测试        |
| `npm run storybook`  | 启动 Storybook               |

Windows 下若单元测试提示缺少 `sed`，请在 Git Bash 中运行 `npm run test:unit`。

## 项目结构

```text
src/i18n/
├── messages/en.ts       # 英文目录，同时是 IntlMessages 类型来源
├── messages/zh.ts       # 中文目录，必须与 en.ts 结构一致
├── config.ts            # 语言列表、默认语言、cookie 与时区
├── detection.ts         # cookie 和浏览器语言检测
├── request.ts           # next-intl 构建配置
└── global.d.ts          # 全局翻译 key 类型

src/contexts/LocaleProvider.tsx     # 运行时语言 Provider
src/components/ui/LocaleSwitcher.tsx # 语言切换器
```

### 分支模型

| 分支      | 用途                              |
| --------- | --------------------------------- |
| `main`    | 官方上游内容的纯净镜像            |
| `i18n-zh` | 默认分支，上游代码 + 中文本地化层 |

不要在 `main` 上开发。所有中文改动、CI 和部署工具都在 `i18n-zh`。

## 翻译维护

### 基本原则

1. 上游负责逻辑、结构、功能、重构和 bug 修复。
2. 本地化层只负责 `useTranslations()` 接线和 `en.ts` / `zh.ts` 文案。
3. 上游新增的界面文字必须同时加入英文与中文目录。
4. 不要在模块顶层调用 `useTranslations()`；表格列等模块级数据结构应改为接收翻译函数的工厂函数。

### 新增或修改文案

直接修改已有 key 的值时，同时更新：

```text
src/i18n/messages/en.ts
src/i18n/messages/zh.ts
```

批量新增文案时，建议先写 `i18n-fragments/<name>.json`，再由单个维护者执行：

```bash
node tools/merge-i18n-fragments.mjs
```

片段格式：

```json
{
  "users": {
    "exampleLabel": {
      "en": "Example label",
      "zh": "示例标签"
    }
  }
}
```

术语以 [docs/I18N-GLOSSARY.md](docs/I18N-GLOSSARY.md) 为准。

### 本地化检查

```bash
node tools/check-catalog-parity.mjs .
node tools/check-translation-keys.mjs
node tools/check-message-rendering.mjs
node tools/check-indentation.mjs .
node tools/check-fork-deps.mjs .
node tools/find-dropped-upstream-code.mjs
pwsh -File tools/check-merge-integrity.ps1
```

只生成报告、不作为硬门禁的扫描工具：

```bash
node tools/find-hardcoded-english.mjs
node tools/check-english-fidelity.mjs
node tools/classify-remaining.mjs
```

## 跟进上游

### 自动同步

[`sync-upstream.yml`](.github/workflows/sync-upstream.yml) 每天检查上游最新 release tag：

- 翻译目录冲突时保留本地中文目录；
- 其余文件发生冲突时中止合并并报告，不自动猜测；
- 合并后必须通过构建与本地化检查才会推送。

推送完成后，[`build-localized.yml`](.github/workflows/build-localized.yml) 会重建并推送多架构镜像。

### 手动同步

```bash
git fetch upstream --tags
git switch i18n-zh
git merge upstream/main
```

解决冲突时遵循同一原则：**上游赢在一切非翻译内容，只在调用点恢复 `t()` 与中文文案。**

完整的自动化流程、冲突类型和历史处理记录见 [docs/I18N-SYNC.md](docs/I18N-SYNC.md)。

## CI 与验证

提交到 `i18n-zh` 后，以下工作流会自动运行：

- [`i18n-parity.yml`](.github/workflows/i18n-parity.yml)：目录一致性、翻译 key、消息渲染、缩进与依赖检查。
- [`build-localized.yml`](.github/workflows/build-localized.yml)：生产构建并推送 GHCR 镜像。
- [`unit-tests.yml`](.github/workflows/unit-tests.yml)：上游单元测试。

交付前至少执行：

```bash
npm run build
npx tsc --noEmit
npm run test:unit
npm run test:i18n
```

`npm run lint` 仍包含上游既有的仓库级配置问题，当前不作为本地化同步门禁。端到端和视觉回归测试需要 Docker 测试环境，建议在修改复杂交互或布局时单独运行。

## 常见问题

### 升级后仍显示旧版本？

浏览器缓存了旧 JS bundle。请硬刷新：

```text
Windows / Linux: Ctrl + Shift + R
macOS: Cmd + Shift + R
```

### 界面仍是英文？

点击右上角地球图标切换语言；也可以清除 `NEXT_LOCALE` cookie 后刷新。

### 侧边栏显示 `development`？

手工构建时没有设置 `NEXT_PUBLIC_DASHBOARD_VERSION`。CI 构建会自动写入版本号。

### 登录页和退出页仍为英文？

这两个页面由 `netbird-server` 服务端渲染，不属于 dashboard 仓库，无法通过替换本镜像翻译。

### 某些功能页面不存在？

EDR/MDM、SCIM、流量事件等功能可能需要 NetBird 商业许可。它们是否存在取决于服务端许可，与中文界面无关。详见 [docs/COMMUNITY-VS-COMMERCIAL.md](docs/COMMUNITY-VS-COMMERCIAL.md)。

### AI 助手在哪里？

自托管环境默认不显示 AI 助手。只有设置 `NETBIRD_ASSISTANT_API_ENDPOINT` 并配置可用助手服务后才会出现入口。

## 反馈

- **翻译错误、漏译、中文排版问题**：请在[本仓库提交 Issue](https://github.com/SupportSpark/dashboard/issues)，附带页面路径、语言和截图。
- **上游功能 bug**：请优先反馈到 [netbirdio/dashboard](https://github.com/netbirdio/dashboard/issues)。
- **安全问题**：请遵循 [NetBird Security Policy](https://github.com/netbirdio/netbird/security/policy)，不要公开披露漏洞细节。

## 许可证

本项目沿用上游 [AGPL-3.0](LICENSE) 许可证。

通过本软件向外部用户提供网络服务时，需要遵守 AGPL-3.0 对源代码提供的要求。本仓库的本地化修改保持公开。
