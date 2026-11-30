# SADF · 空飞研究航模队官网

辽宁科技大学 **空气动力学及飞行器设计与制造研究社**（简称 **空飞研究社** / **空飞研究航模队**）的官方网站。

> 我们希望每个对飞行器感兴趣的人，都能设计并制作出属于自己的航模。
> 这就是空飞研究社的由来。

深色「蓝图工程」视觉：技术网格、等宽数据标签、手绘蓝图线稿，没有图库照片。Astro 静态生成，内容全部由数据文件驱动。

> 本站内容依据队内《空飞研究航模队历史日志》、社团章程草案与成立答辩 PPT 整理。
> 未在原始材料中出现过的参数，一律显示为 `待补录`，不编造数据。

## 技术栈

- **Astro 7** — 静态站点生成，默认零客户端框架；只有后台 `/cms` 与 `/api/cms/*` 走 Vercel Function
- **Tailwind CSS 4** — 通过 `@tailwindcss/vite` 接入，设计令牌集中在 `src/styles/global.css` 的 `@theme`
- **JSON 内容层 + TypeScript 类型包装** — 日志、机型、成员、赛事、文章存放在 `src/content/`
- **可视化内容编辑器** — 本地直接写 JSON；线上通过 GitHub API 提交，Vercel 自动重新构建。密码登录，无数据库
- **蓝图线稿 SVG 组件** — `AircraftArt.astro`，按机型渲染不同布局线稿

## 快速开始

```bash
pnpm install
cp .env.example .env   # 可选：配置后台密码与 GitHub 提交
pnpm dev        # http://localhost:4321
pnpm cms        # 可视化内容编辑器：http://localhost:4321/cms
pnpm build      # 生成 Vercel 输出与 dist/client
pnpm check      # Astro + TypeScript 诊断
```

## 站点结构

| 路径 | 内容 |
| --- | --- |
| `/` | 首页：主视觉、数字看板、五架飞机、赛事与里程碑、最新日志 |
| `/about` | 关于：队伍自述、Fact Sheet、9 个历史节点、四条原则、四项能力 |
| `/aircraft` | 机型档案总览（按固定翼 / 飞翼 / 多旋翼筛选） |
| `/aircraft/[slug]` | 单机资料页：参数表、设计要点、设计故事、试飞记录、前后机型导航 |
| `/competitions` | 赛事与里程碑：按年份归档的时间线 + 赛道说明 |
| `/team` | 团队：组织架构、核心成员、治理结构、三个部门与两个小组、外援与曾任 |
| `/news` | 日志：5 篇深度记录 + 58 条按月分组的完整编年史 |
| `/news/[slug]` | 日志详情 |
| `/join` | 招新：为什么加入、部门与小组、流程、FAQ、联系方式与 mailto 表单 |
| `/404` | 信号丢失页 |

## 内容来源与事实口径

| 内容 | 来源 |
| --- | --- |
| 成立日期、58 条编年记录、历次试飞与炸机、人员任命、CUADC 2026 结果 | `素材/空飞研究航模队历史日志.txt` |
| 社团性质、宗旨、部门职责、治理与表决规则、安全规范 | `素材/空气动力学及飞行器制作及研究社（空飞研究社）社团章程草案.docx` |
| 组织架构、年度计划、器材与活动安排 | `素材/空飞研究社成立答辩PPT.pptx` |
| 标志 | `素材/Logo (W).png`（裁切为 `public/brand/` 下的深浅两版） |

关键事实：

- **研究社由来**：晚自习时的一次书面想法——希望每个对飞行器感兴趣的人，都能设计并制作出属于自己的航模。
- **2025.09.27** 空飞研究社成立。
- **2026.04.11** 注册申请因担责问题被驳回，同日决定以 CUADC 为目标。
- **2026.04.26** 空飞一号（KF-1）首飞，空中解体。
- **2026.06.12** 翔隼改（KF-1F）首飞成功并完成盘旋通场，队内第一次成功试飞、第一次带图传。
- **2026.06.28** KF-1WING 完成队内第一次成功的有飞控飞行（试飞员：陈廷轩）。
- **2026.07.27** CUADC 2026 因指挥混乱失利。
- **2026.08.26** 与 Cobot 协作机器人合并，此后分为 Cobot 协作机器人社团与空飞研究航模队，并行运作；航模队成为辽科大唯一一支航模队。
- **2026.09.23** 注册答辩（陈廷轩）获得成功。
- **2026.09.27 / 09.28** KF-2WING 首飞暴露大桨反扭导致右盘旋困难，次日由熊良玉改进后重新试飞。
- **2026.10.20** 百团大绽，航模队第一次公开表演。
- **当前架构（2026.11）**：Cobot 协作机器人社团与空飞研究航模队并行运作、共用成员。Cobot 社长陈廷轩，研发部梁育铭，运营部李迅吉，空指部部长熊良玉 / 副部长姜宇；航模队队长熊良玉，电控组陈廷轩、梁育铭，机械组姜宇。
- **工作室**：明理楼 34 号 302（`site.location`，外场试飞另计）。

## 目录结构

```
src/
├── components/              # Header / Footer / 卡片 / 蓝图 SVG / CTA / PageHero
├── content/                 # 内容源（编辑器与 GitHub 提交的读写目标）
│   ├── log.json             # 58 条历史日志
│   ├── news.json            # 5 篇深度文章
│   ├── aircraft.json        # 5 架真实机型
│   ├── competitions.json    # 赛事与里程碑
│   ├── members.json         # 组织架构、核心成员、部门与小组、外援
│   └── site.json            # 品牌、使命、导航、联系方式
├── data/                    # 类型定义 + 派生数据（按月分组、统计、查询函数）
│   ├── site.ts
│   ├── log.ts
│   ├── aircraft.ts
│   ├── members.ts
│   ├── competitions.ts
│   └── news.ts
├── lib/cms/                 # 后台运行时：GitHub / 本地存储、密码会话、HTTP 工具
├── layouts/BaseLayout.astro # SEO / OG / JSON-LD / favicon / 滚动动效 / 数字滚动
├── pages/                   # 各路由页面
│   ├── cms/                 # /cms 编辑器与 /cms/login 登录页（按需渲染）
│   └── api/cms/             # login / logout / collections / data（Vercel Function）
└── styles/global.css        # Tailwind 主题、组件类、动效
cms/                         # 编辑器 schema 与前端界面（服务端 API 在 src/pages/api/cms）
scripts/cms.mjs              # `pnpm cms` 启动脚本
public/
├── brand/                   # 标志（浅底 / 深底）与 512 图标
├── favicon.png              # 64px favicon
├── og.png                   # 1200×630 社交分享图
└── robots.txt
素材/                        # 原始素材（不进入仓库，见 .gitignore）
```

## 可视化内容编辑器

本站自带一个可视化 CMS，本地与线上共用同一套界面，不需要账号、数据库或云端 CMS 服务：

```bash
pnpm cms
```

启动后会打开 <http://localhost:4321/cms>（`pnpm dev` 同样可以访问这个地址）。

| 分类 | 对应页面 | 可以做什么 |
| --- | --- | --- |
| 历史日志 | `/news` 编年史 | 追加、修改、删除记录；标记里程碑 |
| 文章 | `/news/[slug]` | 新建深度文章、修改正文段落与图注 |
| 机型档案 | `/aircraft/[slug]` | 新建机型、参数表、设计要点、试飞记录 |
| 赛事与里程碑 | `/competitions` | 维护赛事、里程碑、目标与说明 |
| 团队与组织 | `/team`、`/join` | 架构图、核心成员、部门与小组、外援 |
| 站点设置 | 全站 | 品牌名称、使命、邮箱、地点、导航 |

编辑规则：

- **保存**：`Ctrl / Cmd + S` 或右上角「保存」。本地模式写入 `src/content/*.json`；线上模式提交到 GitHub，Vercel 随后自动重新部署。
- **撤销修改**：放弃本次未保存的改动，回到上次保存的版本。
- **新增 / 删除**：列表上方「新增」；编辑器右上角「删除」。
- **排序**：日志、文章、赛事保存时按日期自动排序；机型与部门用列表上的 ▲▼ 手动排序。
- **校验**：必填项、枚举值、链接标识格式与唯一性会在保存前检查，不通过不会写文件。
- **备份**：本地模式保存前把旧版本写入 `.cms-backups/`，每类保留最近 30 份；线上模式以 Git 提交历史为准。
- **冲突**：多人同时编辑同一分类时，后保存的一方会收到「内容已被其他人更新」，刷新后重新编辑即可。

### 两种运行模式

| 环境 | 存储 | 登录 | 保存后 |
| --- | --- | --- | --- |
| 本地 `pnpm dev` | 直接写 `src/content/*.json` | 默认免登录；设置 `CMS_PASSWORD` 后需要登录 | 开发服务器热更新，预览立即刷新 |
| Vercel | GitHub Contents API 提交到仓库 | 必须登录（`CMS_PASSWORD`） | 触发 Vercel 重新构建，约 1 分钟上线 |

线上环境变量（Vercel → Project Settings → Environment Variables）：

| 变量 | 必填 | 说明 |
| --- | --- | --- |
| `CMS_PASSWORD` | 是 | 后台密码。请使用长随机字符串，不要与邮箱等复用 |
| `CMS_SESSION_SECRET` | 否 | 会话签名密钥；留空时由 `CMS_PASSWORD` 派生，修改密码会使登录失效 |
| `GITHUB_REPO` | 是 | 形如 `owner/repo`，必须与 Vercel 自动部署的仓库一致 |
| `GITHUB_TOKEN` | 是 | Fine-grained PAT，只授予该仓库的 **Contents: Read and write** |
| `GITHUB_BRANCH` | 否 | 默认 `main`，需与 Vercel 跟踪的分支一致 |
| `GITHUB_API_URL` | 否 | 默认 `https://api.github.com`，GitHub Enterprise 才需要改 |
| `CMS_STORAGE` | 否 | 强制 `github` / `fs`；默认本地 `fs`、Vercel `github` |

登录与会话：

- 密码通过 `/api/cms/login` 校验，成功后写入 7 天有效的 `HttpOnly` + `SameSite=Lax` 会话 Cookie，签名算法 HMAC-SHA256。
- 所有 CMS API 都要求登录；写操作额外校验 `Origin`，拒绝跨站提交。
- 登录失败会延迟 400ms 响应，降低暴力尝试速度；公开部署时仍建议使用强密码并开启 Vercel 的访问日志。
- 后台页面带 `noindex`，不会进入 sitemap；`/cms` 与 `/api/cms/*` 是唯一的服务端路由，其余页面仍是纯静态。

> 线上保存 = 直接向仓库提交内容。`GITHUB_TOKEN` 只放在 Vercel 环境变量里，绝不要提交到仓库或写进前端代码。

### 数据文件

`src/content/` 是唯一内容源；`src/data/*.ts` 只保留类型、查询函数和派生数据（按月分组、年份归档、统计数字）。直接改 JSON 也可以，但推荐用编辑器，避免格式或枚举值写错。

新增日志、文章、机型后，首页数字看板与关于页 Fact Sheet 的统计会自动重新计算，不需要手改。

## 设计系统

- 主色 `--color-accent` `#4cc9f0`；背景 `--color-ink-950` `#04070d`；文字 `--color-fog` / `--color-mist`
- 字体：中文正文 `Noto Sans SC`，数字与标签 `JetBrains Mono`，英文标题 `Sora`
- 组件类：`.panel`、`.chip`、`.mono-label`、`.btn`、`.link-arrow`、`.display`、`.prose-sadf`
- 背景：`.bp-grid` / `.bp-grid-fine` / `.radial-glow`
- 滚动出现：元素加 `data-reveal`，可配 `style="--reveal-delay:80ms"`；已适配 `prefers-reduced-motion`
- 数字滚动：`data-count` + `data-suffix`

## 报名表单

`/join` 的表单是纯静态 mailto 兜底：提交后调用系统邮件客户端，把内容发到 `site.email`（当前为占位地址 `join@sadf.club`，正式启用前请以社团群 / 现场为准）。
需要真正收集数据时，可替换为 Formspree、Supabase Edge Function、飞书多维表格 API 或自建接口。

## 部署

项目使用 `@astrojs/vercel` 适配器。除了 `/cms` 与 `/api/cms/*` 走 Vercel Function，其余页面全部在构建期静态生成。

```bash
pnpm build
# 静态页面：dist/client（同时复制到 .vercel/output/static）
# Vercel 输出：.vercel/output
```

`astro preview` 不支持该适配器；本地要连同后台函数一起预览，请用 `pnpm dlx vercel dev` 并 link 到 Vercel 项目。

### Vercel（含线上后台）

1. 把仓库推送到 GitHub（`main` 分支）。
2. Vercel → Add New Project → 导入该仓库，Framework Preset 选 **Astro**，构建命令保持 `pnpm build`。
3. 在 Environment Variables 配置 `CMS_PASSWORD`、`GITHUB_REPO`、`GITHUB_TOKEN`（可选 `CMS_SESSION_SECRET`、`GITHUB_BRANCH`）。
4. 部署完成后访问 `https://<你的域名>/cms`，用 `CMS_PASSWORD` 登录。

保存流程：后台保存 → 调用 GitHub API 提交 `src/content/*.json` → Vercel 检测到新提交 → 自动重新构建 → 线上内容更新。若自动部署没有触发，检查 Vercel 项目是否绑定了同一个仓库与分支。

### 其他静态托管

`pnpm build` 会生成静态页面到 `dist/client`，可以上传到 Netlify / Cloudflare Pages / Nginx。但静态托管没有 Vercel Function，`/cms` 与线上保存不可用，只能本地编辑后重新构建。老的 `dist/` 根目录不再产出，Publish directory 请填 `dist/client`。

部署前需要替换：

1. `astro.config.mjs` 的 `site`（当前 `https://sadf.example.com`，影响 canonical / OG / sitemap）
2. `public/robots.txt` 里的 Sitemap 地址
3. 站点设置（`pnpm cms` → 站点设置，或 `src/content/site.json`）：`email`、`qqGroup`、`location` 与 `icp`（备案后填写，否则留空）

## 说明

- 项目显式依赖 `cookie@^2.0.2`，用于绕开部分开发机上层 `node_modules` 中旧版 `cookie` 遮蔽 Astro 7 依赖的问题；干净环境中保留无副作用。
- 站内图像目前只有真实标志与蓝图线稿，现场照片待补。接入照片时建议放在 `src/assets/` 并用 Astro `<Image>` 优化。
- 未标注单位的参数（如翼展）在原始日志中没有给出，页面显示 `待补录`，请勿自行补数。
