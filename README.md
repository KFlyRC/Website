# 空飞研究社(SADF) · 官网

辽宁科技大学 **空气动力学及飞行器设计与制造研究社(SADF)**（简称 **空飞研究社**）的官方网站。

> 我们希望每个对飞行器感兴趣的人，都能设计并制作出属于自己的航模。
> 这就是空飞研究社的由来。

站点在原来的 Astro 多页官网与 CMS 基础上整体升级为「深色圆角卡片」视觉：`#0E1114` 点阵背景、`#030404` 大圆角面板、Inter 字体、白色胶囊按钮与 SADF 品牌红点缀。首页首屏使用 React 18 孤岛 + 三栏同步切片视频墙，下方保留原有数据驱动的全部内容板块。

## 技术栈

- **Astro 7** — 静态页面 + `/cms`、`/api/cms/*` 服务端路由（本地 `@astrojs/node`，Vercel 构建时自动使用 `@astrojs/vercel`）
- **React 18** — 仅首页首屏 `src/components/SadfHero.tsx` 作为 `client:load` 孤岛水合
- **Tailwind CSS 4** — `@tailwindcss/vite`，设计令牌位于 `src/styles/global.css`
- **Inter Variable** — 本地字体 `@fontsource-variable/inter`；中文使用 Noto Sans SC / 系统字体回退
- **JSON 内容层** — 日志、机型、成员、赛事、文章、站点设置存放在 `src/content/`
- **可视化内容编辑器** — 本地直接写 JSON；线上通过 GitHub API 提交，Vercel 自动重新构建

## 快速开始

```bash
pnpm install
cp .env.example .env   # 可选：配置后台密码与 GitHub 提交
pnpm dev               # http://localhost:4321
pnpm cms               # 本地 CMS：http://localhost:4321/cms
pnpm check             # Astro + TypeScript 诊断
pnpm build             # 本地生成 Node 独立服务；Vercel 构建时自动切换 Vercel Adapter
pnpm preview           # 预览构建结果（含 /cms 与 /api/cms）
```

## 首页视觉与视频墙

- `src/components/SadfHero.tsx` 负责首屏：本地 `/public/boomerang.mp4` 只播放一次，`requestVideoFrameCallback`（降级 `requestAnimationFrame`）把每一帧捕获到最大宽度 960px 的离屏 canvas；结束后用 30 FPS `requestAnimationFrame` 循环往返播放，不使用 `currentTime` 反向 seek。
- 所有可见卡片 canvas 被当作一张连续的 `cover` 画面：总宽度 `cw * n`，按卡片切分水平切片；小于 `sm` 时只显示第一栏。
- 首屏叠加层：底部渐变、左侧简介与「加入我们 / 浏览飞行器」、右侧大标题「让它飞起来。/ 再让它飞得更好。」、中栏 `hero-pill.svg` 胶囊海报和 Orb 光晕。
- 首屏之后保留原首页板块：关键词跑马灯、数据看板、关于、制作流程、机队、赛事里程碑、日志与招新 CTA。

## 站点结构

| 路径 | 内容 |
| --- | --- |
| `/` | 首页：全屏视频 Hero + 数据、关于、流程、机队、赛事、日志 |
| `/about` | 关于：自述、Fact Sheet、历史节点、原则与能力 |
| `/aircraft` | 机型档案（固定翼 / 飞翼 / 多旋翼筛选） |
| `/aircraft/[slug]` | 单机资料页 |
| `/competitions` | 赛事与里程碑时间线 |
| `/team` | 团队、组织架构、部门与小组 |
| `/news` | 深度日志 + 编年史 |
| `/news/[slug]` | 日志详情 |
| `/join` | 招新与联系方式 |
| `/cms` | 内容编辑器（登录后使用） |
| `/api/cms/*` | 登录、会话、内容读写接口 |

## CMS

- 本地 `pnpm dev`：直接读写 `src/content/*.json`；未设置 `CMS_PASSWORD` 时免登录，保存前会备份到 `.cms-backups/`。
- Vercel：必须配置 `CMS_PASSWORD`，通过 GitHub Contents API 提交到仓库并触发重新部署。
- 线上环境变量：`CMS_PASSWORD`、`CMS_SESSION_SECRET`、`GITHUB_REPO`、`GITHUB_TOKEN`、`GITHUB_BRANCH`、`CMS_STORAGE`（说明见 `.env.example`）。
- SEO 环境变量：`SITE_URL` 控制 canonical、sitemap、robots.txt 与 RSS 的站点绝对地址，默认值为 `https://sadf.mscaome.top`，可在 Vercel 中覆盖。
- 编辑器界面与登录页已同步为新的深色点阵 + 圆角面板风格；内容按「文章信息 / 正文内容 / 发布设置」等分组卡片组织，条目顶部提供摘要标签与文件路径，预览面板按需展开。
- 文章正文与机型「设计复盘」提供 Typora 风格 Markdown 编辑器：分栏实时预览、大纲、源码 / 预览切换、专注模式、格式工具栏与常用快捷键；保存后由 `src/lib/markdown.ts` 安全渲染为页面 HTML。
- 编辑器扩展：Ruby 注音 `{文字|注音}`、Spoiler `||遮盖文字||`、悬浮 Hint `[文字]{提示内容}`、两栏 `:::columns`、Chart.js 图表（`chart` 代码块 + JSON）、盘古之白一键排版。

## 目录结构

```
cms/                         # 编辑器 schema 与前端界面
scripts/cms.mjs              # pnpm cms 启动脚本
public/
├── boomerang.mp4            # 首页视频墙素材（本地托管）
├── hero-pill.svg            # 首页中栏胶囊海报
├── brand/ favicon.png og.png robots.txt
src/
├── components/
│   ├── SadfHero.tsx         # React 首屏孤岛
│   ├── Header.astro Footer.astro PageHero.astro CtaBanner.astro
│   ├── AircraftArt.astro AircraftCard.astro SectionHeading.astro
├── content/                 # CMS 维护的 JSON 内容
├── data/                    # 类型与派生数据
├── layouts/BaseLayout.astro
├── pages/                   # 公开页面、/cms、/api/cms
├── lib/cms/                 # GitHub / 本地存储、会话、HTTP 工具
└── styles/global.css        # Tailwind 主题、组件类、动效
```
