# DramaPass 前端

追剧网站前端：React 18 + TypeScript + Vite + **Tailwind CSS v4** + React Router + TanStack Query + Zustand + ArtPlayer + hls.js。

样式全部用 Tailwind 原子类（`src/styles/global.css` 仅保留 `@theme` 主题令牌、全局 base、`can-hover` 自定义变体与页面入场动画）。主题色令牌：bg / surface / surface-2 / ink / muted / accent / line，对应 `bg-bg`、`text-accent`、`border-line` 等。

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
| 邮箱注册 / 登录 / 登出 | `POST /api/auth/register` `/login` `/logout` |
| 刷新 Token | `POST /api/auth/refresh` |
| 当前用户（含邮箱、会员到期时间） | `GET /api/user/me` |
| 修改邮箱（需验证当前密码） | `PATCH /api/user/email` |
| 修改密码（需验证当前密码） | `PATCH /api/user/password` |
| 收藏列表 / 添加 / 取消 | `GET/POST/DELETE /api/user/favorites` |
| 会员套餐（无需登录） | `GET /api/membership/plans` |
| 创建支付订单（仅传 planId） | `POST /api/membership/orders` |
| 查询自己的订单 | `GET /api/membership/orders/{id}` |
| 提交问题反馈（需登录） | `POST /api/feedback` |
| 渠道支付页（页面非 API，免 Token） | `GET /api/pay/{orderId}` |

响应统一为 `{ success, data }`，拆包在 `src/api/client.ts` 的拦截器里。

**统计请求头**：所有经 `httpClient` 发出的请求自动带 5 个头，后端据此记录访问/播放，前端不调上报接口：`X-Device-Id`（localStorage 持久化的 UUID）、`X-Platform`（`web_mobile`/`web_pc`，按 `pointer: coarse` 判断）、`X-Locale`（`navigator.language`）、`X-Network`（`connection.type` 接入类型，与 App 口径一致；取不到或 `unknown` 不传，不用 `effectiveType` 兜底）、`X-App-Version`（`package.json` 版本，构建期注入）。实现见 `src/api/tracking.ts`，细节见 `docs/统计接入.md`。`/api/events` 广告上报是 App 在用，Web 端未接。

**Umami 网站统计**：云版脚本 `https://cloud.umami.is/script.js` 由 `vite.config.ts` 的插件按环境注入到 `index.html`（占位注释 `<!-- UMAMI_SCRIPT -->`），website id 取自 `.env` 的 `VITE_UMAMI_ID`。**默认本地 dev 不加载脚本、生产 build 才加载**（dev 的 HTML 里没有该 script，彻底不上报），避免调试流量污染统计；`.env` 里设 `VITE_UMAMI_ENABLED=true` 可在 dev 强制开启、`=false` 可连生产也关闭。Umami 自动监听 History API，SPA 路由切换自动记页面浏览，无需手动埋点。它与后端埋点互补：Umami 看 UV/PV、来源、地域、停留，后端埋点看访问/播放/设备。

**认证**：JWT。登录/注册成功后 access_token / refresh_token 存 `localStorage`（`src/api/token.ts`）；axios 请求拦截器自动带 `Bearer` 头，401 时用 refresh_token 静默续期——刷新期间其他 401 请求排队等待，拿到新 token 后各自重试一次（防循环）。

**邮箱登录/注册**：本站只用邮箱（后端也支持用户名，前端不暴露）。注册仅传 `{ email, password }`，用户名由后端按邮箱前缀自动生成；登录传 `{ email, password }`。返回的用户快照含 `email`（可能为 null）。上次登录的邮箱记在 `localStorage`，用于回填和入口判断（老数据存的是用户名，兼容读取）。

**账号安全**：`/dashboard/settings` 两块表单对接 `PATCH /api/user/email` 与 `/api/user/password`，都需验证当前密码。改邮箱成功后同步本地用户快照并刷新 `/user/me`；改密码成功后后端撤销其它设备会话，当前会话不受影响。错误码 `INVALID_PASSWORD`（当前密码错误）、`EMAIL_TAKEN`（邮箱被占用）有专门文案。

**观看历史与续播进度**：后端未提供历史/进度接口，保存在浏览器 `localStorage`（`src/api/progress.ts`）。若后端后续补上接口，只需替换该文件。

**多语言**：基于 `i18next` + `react-i18next`，目前支持简体中文（zh）与 English（en）。语言选择持久化在 `localStorage`，首次按 `navigator.language` 推断（非中文语种先落 en），切换时同步 `<html lang>`；组件用 `useI18n()` 的 `t()`，API/错误码层用 `i18n.t()` 全局调用。字典在 `src/i18n/locales/`，`en.ts` 以 `zh.ts` 的类型为约束（缺 key 会编译报错），加语种只需新增字典 + 在 `SUPPORTED_LANGUAGES`/`detectLanguage` 里登记。**政策与隐私有中英两份文档**（`policies.ts` / `policies.en.ts`），按界面语言切换。**边界**：后端下发的内容数据（楼层标题、剧名、剧情简介、标签、套餐名）不随界面语言翻译，仍为后端原值；若要内容也 multilingual，需后端提供多语言字段。

**收藏**：登录后走后端 `/api/user/favorites`，列表由 React Query 缓存共享（后端没有"是否已收藏"单查接口，统一以列表判定）；切换收藏为乐观更新，失败回滚。未登录点收藏会引导去登录。历史与收藏互相独立。收藏图标全站统一用金色五角星（StarIcon，收藏态 `#ffc53d`），与评分/标签的金色系一致。

**问题反馈**：`/dashboard/feedback` 提交到 `POST /api/feedback`（需登录）。`type` 是自由字符串（非空、≤20 字），后端不校验枚举、只作消息前缀，故分类由前端定义（`FEEDBACK_TYPES`：播放问题/内容错误/剧集缺失/功能建议/其他）；`description` 必填（≤300 字），另带 `videoId`/`episode`/`systemInfo` 可选字段（前端自动填 UA 前 100 字）。视频标题、昵称、IP 由服务端补齐。错误码 `429` 限流、`503` 后台频道未配置，均有专门文案。若以后要按类型筛选统计，需后端把 `type` 改为枚举并单独存字段。

**会员与支付**：套餐列表取 `/api/membership/plans`，`price` 是币种最小单位整数，界面展示 `displayPrice`。下单传 `{ planId, returnUrl? }`（价格由服务端决定），`returnUrl` 为支付完成后浏览器同步跳回的展示页地址。成功后在**新标签页**打开 `GET /api/pay/{orderId}`（普通新标签页、不指定尺寸，PC/手机统一；主站订阅页始终保留，支付标签页回跳失败关掉即可，付完由 returnUrl 跳回结果页）。该页是后端页面：`html` 模式输出渠道页、`redirect` 模式自动 302；免 Token、`no-store`，生产须 https 避免混合内容拦截。支付页挂在 `/api` 下，与前端结果页 `/pay/result` 不再共用前缀，Nginx 只需把 `/api` 整体反代到后端即可，无需为 `/pay` 单列规则。

`returnUrl` 指向前端 `/pay/result`（独立页、无 header）：渠道付完同步跳回该页展示结果。因下单时 orderId 尚未生成、无法预填进 returnUrl，**下单前先生成本地 `ref` 拼进 `returnUrl?ref=`，下单成功后把 `ref → orderId` 绑定存 localStorage**；结果页按 `ref → URL orderId → 本地最近订单` 的优先级定位订单——这样多个订单并存（先下周卡未付、再下月卡）时，每次支付凭自己 URL 的 ref 精确找回本单，不会串单（最多保留 20 条映射）。结果页轮询 `GET /api/membership/orders/{id}` 展示状态（pending/paid/closed/refunded，终态停轮询，见 `useOrder`）。**支付结果以后端渠道回调为准，前端不按支付页返回判定**：结果页在订单变 paid 后重新拉 `/api/user/me`；用户切回订阅页时（window focus）也重拉一次，让主站标签页的会员态同步。会员有效性只看 `membershipExpiresAt`（毫秒时间戳）> `Date.now()`，无单独会员状态接口。登录/退出会清掉 `me` 缓存防串号。

## 页面与路由

| 路由 | 页面 |
|---|---|
| `/` | 首页：横屏广告 banner + 后端编排楼层（横向单行滚动）+ 最近更新网格 |
| `/watch/:dramaId`、`/watch/:dramaId/:episode` | 播放页（独立路由，不套 header，沉浸观看） |
| `/login`、`/register` | 邮箱登录/注册（独立路由，不带 header；新用户优先注册页） |
| `/dashboard` | 个人中心：概览、收藏（后端同步）、历史（本地）、订阅、反馈（后端提交）、设置（改邮箱/密码）、政策与隐私（3 文档 Tab）、语言（切换中英）面板 |

非首页/播放页的子页面共用 `SubPageHeader`（无 banner 场景的顶部栏）。

## 目录结构

```
src/
├── api/
│   ├── client.ts     axios 实例 + {success,data} 拆包 + 401 静默刷新
│   ├── drama.ts      视频列表/详情/配置/首页聚合（banner + 楼层）
│   ├── auth.ts       注册/登录/登出/当前用户（me）/改邮箱/改密码
│   ├── membership.ts 会员套餐/下单/订单查询
│   ├── feedback.ts  问题反馈提交（POST /api/feedback）
│   ├── token.ts      Token/用户快照/上次邮箱的 localStorage 读写
│   ├── tracking.ts   统计请求头（设备 ID/平台/语言/网络/版本）
│   ├── favorites.ts  收藏（对齐 /api/user/favorites，需登录）
│   └── progress.ts   本地观看进度（localStorage）
├── components/
│   ├── layout/AppLayout.tsx     带 header 的主布局（首页/清单/个人中心）
│   ├── player/HlsPlayer.tsx     播放器（hls.js + 续播 + 进度回调）
│   └── common/
│       ├── DramaCard.tsx        剧集卡片（hover 放大/浮层全站统一封装）
│       ├── HeroBanner.tsx       横屏广告 banner（分页按钮 + hover 浮现）
│       ├── SubPageHeader.tsx    子页面顶部栏
│       └── Empty.tsx            通用空状态（图标 + 文案 + 行动按钮）
├── hooks/
│   ├── useDramas.ts      列表/详情/首页/收藏等 TanStack Query hooks
│   ├── useAuth.ts        登录态 + 改邮箱/改密码
│   ├── useMembership.ts  套餐/me/下单 + 错误码文案映射
│   ├── useFeedback.ts    反馈提交 + 错误码文案映射
│   └── useDocumentMeta.ts   浏览器 title + description（各叶子页面设置，离开还原）
├── pages/             首页 / 播放页 / 登录注册 / 个人中心 / 订阅 / 反馈 / 设置 / 政策隐私 / 支付结果页
├── i18n/
│   ├── index.ts       i18next 初始化 + 语言检测/持久化 + html lang 同步
│   ├── useI18n.ts     组件侧 t() / language / setLanguage 入口
│   └── locales/       zh.ts（基准字典）/ en.ts（类型约束与 zh 一致）
├── content/
│   ├── policies.ts      政策与隐私中文文档（模板，需法务审核后上线）
│   └── policies.en.ts   政策与隐私英文文档（与 zh 同结构）
├── store/
│   ├── auth.ts        Zustand 登录态（用户快照）
│   └── player.ts      播放器偏好
├── types/             对齐 OpenAPI 的类型定义
├── config.ts          基础地址、进度节流间隔
└── App.tsx            路由 + QueryClient（页面静态引入）
```

## 关键行为

- **首页楼层**：楼层编排来自后端 `GET /api/video/home`（`sections[].kind: manual|category`），前端按序渲染。每层横向单行滚动：手机拖动 + snap；PC（`md:can-hover` 纯 CSS 判断，不用 JS）一次展示整卡 + 半张预告，出血区只有翻页按钮可点、点卡片不进详情。卡片宽度按断点自适应 `calc((100% - gap)/N.5)`，不写死高度。
- **卡片 hover**：放大 + 浮层详情封装在 `DramaCard` 内，向下生长（`origin-top`）占住标题空位；仅在 `@media (hover: hover)` 精确指针设备生效（自定义变体 `can-hover`），手机触屏不触发。
- **无过渡页**：点卡片直接进播放页。选集：URL 带集数播该集；否则有进度接着播，没进度从第 1 集开始。进入后把集数写回地址栏。浏览器标签随剧名+集数变化（`剧名 第N集 - DramaPass`），description 取剧情简介。各页面（首页/搜索、登录注册、订阅、个人中心各面板）均设置独立 title，离开自动还原默认。
- **付费集解锁**：`isFree` 的集任何人可看，其余需有效会员（`/api/user/me` 的 `membershipExpiresAt > Date.now()`）。无权限点付费集弹订阅提示、不跳转；会员正常播放。选集网格标识：免费集无标记，付费集非会员显示锁、会员显示金色皇冠（未选中调淡、选中亮金）。会员态异步加载期间不写 URL、不初始化播放器，避免会员被短暂误判而回退到免费集。
- **播放页布局**（仿 flextv.cc）：左侧播放器 + 叠在画面上的圆形上下集按钮（hover 出标签，首/末集禁用）；右侧标题、金色标签、3 行截断可展开的简介、6 列选集网格（当前集红框）。
- **续播**：`HlsPlayer` 判断进度属于当前集时 seek 到上次位置；播放中每 5 秒回调进度存本地，退出补报。
- **banner 跳转**：`linkUrl` 为 `/video/xx` 转站内播放页，`http(s)` 开新窗口。
- **header**：固定定位；顶部时透明渐变浮在 banner 上，下滑 >20px 淡入实体背景（渐变层与实体层双层 + opacity 过渡）。PC 高 72px，main 用 `pt-16 lg:pt-[72px]` 占位，banner 用对应负 margin 铺到顶端。
- **页面入场动画**：路由切换时新挂载的页面容器走 `.page-in`（180ms 淡入，`src/styles/global.css`），只作用于页面内容，静态框架（header / 侧栏）不参与，不会出现整页变暗或抖动。**刻意不用 View Transitions**——没有整页快照，避免切页时画面闪一下。为此页面全部静态引入、不做 lazy 拆包（组件立即挂载，避免 Suspense 的"加载中..."闪烁）；播放器体积靠独立 chunk 隔离，不拖慢首屏。用户系统开启"减少动态效果"时动画压到 0.01ms 近乎瞬时。

## 后端能力接入情况

已接：首页楼层 `/api/video/home`、广告 `home_banner`、认证 `/api/auth/*`（邮箱注册/登录）、当前用户 `/api/user/me`（邮箱 + 会员态）、改邮箱 `/api/user/email`、改密码 `/api/user/password`、收藏 `/api/user/favorites`、会员订阅 `/api/membership/*` + 支付页 `/api/pay/{orderId}`、问题反馈 `/api/feedback`。

暂未用：点赞 `/api/user/likes`、广告 `search_banner`/`feed`、聊天、事件埋点等（以 OpenAPI 为准）。

生产部署注意：把 `/api` 整体反代到后端即可（支付页 `/api/pay/{orderId}` 已包含在内），`/pay/result` 不带 `/api` 前缀、天然留给前端 SPA（returnUrl 回跳落点）；支付页须 https。开发期 Vite 同样只配 `/api` 代理。
