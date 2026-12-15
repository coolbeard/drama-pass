# DramaPass 前端

追剧网站前端：React 18 + TypeScript + Vite + **Tailwind CSS v4** + React Router + TanStack Query + Zustand + ArtPlayer + hls.js。

样式全部用 Tailwind 原子类（`src/styles/global.css` 仅保留 `@theme` 主题令牌、全局 base 与 `can-hover` 自定义变体）。主题色令牌：bg / surface / surface-2 / ink / muted / accent / line，对应 `bg-bg`、`text-accent`、`border-line` 等。

已对接本地后端 **Mini Reel API**（`http://localhost:8787`，OpenAPI 见 `http://localhost:8787/openapi.public.json`），不再使用 mock 数据。

## 快速开始

```bash
bun install
bun run dev        # http://localhost:5173
bun run build      # 类型检查 + 生产构建
bun run typecheck
```

开发期 Vite 把 `/api` 代理到 `http://localhost:8787`（见 `vite.config.ts`）。生产由 Nginx/网关把 `/api` 转发到后端即可。

## 数据与接口

| 功能 | 接口 |
|---|---|
| 首页聚合（banner + 后端编排楼层） | `GET /api/video/home` |
| 短剧分页列表（分类/关键词筛选） | `GET /api/video` |
| 短剧详情（含分集 m3u8 列表） | `GET /api/video/{id}?source=home` |
| 系统配置（分类、广告位） | `GET /api/config` |
| 注册 / 登录 / 登出 | `POST /api/auth/register` `/login` `/logout` |
| 刷新 Token | `POST /api/auth/refresh` |
| 收藏列表 / 添加 / 取消 | `GET/POST/DELETE /api/user/favorites` |

响应统一为 `{ success, data }`，拆包在 `src/api/client.ts` 的拦截器里。

**认证**：JWT。登录/注册成功后 access_token / refresh_token 存 `localStorage`（`src/api/token.ts`）；axios 请求拦截器自动带 `Bearer` 头，401 时用 refresh_token 静默续期——刷新期间其他 401 请求排队等待，拿到新 token 后各自重试一次（防循环）。

**观看历史与续播进度**：后端未提供历史/进度接口，保存在浏览器 `localStorage`（`src/api/progress.ts`）。若后端后续补上接口，只需替换该文件。

**收藏**：登录后走后端 `/api/user/favorites`，列表由 React Query 缓存共享（后端没有"是否已收藏"单查接口，统一以列表判定）；切换收藏为乐观更新，失败回滚。未登录点收藏会引导去登录。历史与收藏互相独立。

## 页面与路由

| 路由 | 页面 |
|---|---|
| `/` | 首页：横屏广告 banner + 后端编排楼层（横向单行滚动）+ 最近更新网格 |
| `/watch/:dramaId`、`/watch/:dramaId/:episode` | 播放页（独立路由，不套 header，沉浸观看） |
| `/login`、`/register` | 登录/注册（独立路由，不带 header；新用户优先注册页） |
| `/watchlist` | 追剧清单：本地观看进度/续播列表 |
| `/dashboard` | 个人中心：概览、收藏（后端同步）、历史（本地）、订阅面板；语言/设置/反馈/协议为占位面板 |

非首页/播放页的子页面共用 `SubPageHeader`（无 banner 场景的顶部栏）。

## 目录结构

```
src/
├── api/
│   ├── client.ts     axios 实例 + {success,data} 拆包 + 401 静默刷新
│   ├── drama.ts      视频列表/详情/配置/首页聚合（banner + 楼层）
│   ├── auth.ts       注册/登录/登出
│   ├── token.ts      Token/用户快照/上次用户名的 localStorage 读写
│   ├── favorites.ts  收藏（对齐 /api/user/favorites，需登录）
│   └── progress.ts   本地观看进度（localStorage）
├── components/
│   ├── layout/AppLayout.tsx     带 header 的主布局（首页/清单/个人中心）
│   ├── player/HlsPlayer.tsx     播放器（hls.js + 续播 + 进度回调）
│   └── common/
│       ├── DramaCard.tsx        剧集卡片（hover 放大/浮层全站统一封装）
│       ├── HeroBanner.tsx       横屏广告 banner（分页按钮 + hover 浮现）
│       └── SubPageHeader.tsx    子页面顶部栏
├── hooks/
│   ├── useDramas.ts   列表/详情/首页/收藏等 TanStack Query hooks
│   └── useAuth.ts     登录态
├── pages/             首页 / 播放页 / 登录注册 / 追剧清单 / 个人中心 / 订阅
├── store/
│   ├── auth.ts        Zustand 登录态（用户快照）
│   └── player.ts      播放器偏好
├── types/             对齐 OpenAPI 的类型定义
├── config.ts          基础地址、进度节流间隔
└── App.tsx            路由 + QueryClient + 页面级 lazy 拆包
```

## 关键行为

- **首页楼层**：楼层编排来自后端 `GET /api/video/home`（`sections[].kind: manual|category`），前端按序渲染。每层横向单行滚动：手机拖动 + snap；PC（`md:can-hover` 纯 CSS 判断，不用 JS）一次展示整卡 + 半张预告，出血区只有翻页按钮可点、点卡片不进详情。卡片宽度按断点自适应 `calc((100% - gap)/N.5)`，不写死高度。
- **卡片 hover**：放大 + 浮层详情封装在 `DramaCard` 内，向下生长（`origin-top`）占住标题空位；仅在 `@media (hover: hover)` 精确指针设备生效（自定义变体 `can-hover`），手机触屏不触发。
- **无过渡页**：点卡片直接进播放页。选集：URL 带集数播该集；否则有进度接着播，没进度从第 1 集开始。进入后把集数写回地址栏。
- **播放页布局**（仿 flextv.cc）：左侧播放器 + 叠在画面上的圆形上下集按钮（hover 出标签，首/末集禁用）；右侧标题、金色标签、3 行截断可展开的简介、6 列选集网格（当前集红框）。
- **续播**：`HlsPlayer` 判断进度属于当前集时 seek 到上次位置；播放中每 5 秒回调进度存本地，退出补报。
- **banner 跳转**：`linkUrl` 为 `/video/xx` 转站内播放页，`http(s)` 开新窗口。
- **header**：固定定位；顶部时透明渐变浮在 banner 上，下滑 >20px 淡入实体背景（渐变层与实体层双层 + opacity 过渡）。PC 高 72px，main 用 `pt-16 lg:pt-[72px]` 占位，banner 用对应负 margin 铺到顶端。
- **代码分割**：播放页、追剧清单、登录页、个人中心各面板均 lazy 按需加载，播放器体积不拖慢首屏。

## 后端能力接入情况

已接：首页楼层 `/api/video/home`、广告 `home_banner`、认证 `/api/auth/*`、收藏 `/api/user/favorites`。

暂未用：点赞 `/api/user/likes`、`/api/user/me`、广告 `search_banner`/`feed`、聊天、反馈、事件埋点等（以 OpenAPI 为准）。
