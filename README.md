# 名医入企 · 北京大学国际医院企业健康服务 H5

北京大学国际医院面向保险公司、银行与企业客户提供的专家到企服务预约平台。
本项目是原演示站的 Vue 3 全量迁移版，使用独立仓库与独立本地数据前缀，不影响
`pkuih-enterprise-health` 旧项目。

## 在线地址

- 演示站：https://baoweidong.github.io/pku-vue/
- 仓库：https://github.com/BAOWEIDONG/pku-vue

## 技术栈

- Vue 3.5 + Vite 7
- Vue Router 4（Hash 路由，适配 GitHub Pages 与微信刷新）
- Pinia 3
- Vant 4（作为团队约定依赖保留，现有品牌界面由项目自有组件实现，避免全局样式覆盖）
- Playwright / Vitest

## 本地启动

```bash
npm install
npm run dev
```

生产构建与测试：

```bash
npm test
npm run build
npm run preview
```

浏览器冒烟测试（首次运行需安装 Chromium）：

```bash
npx playwright install chromium
npm run test:e2e
```

`npm run test:e2e` 会自动启动 Demo 前端、API 模式前端与 Mock API，覆盖机构登录、
院方登录、登录态恢复、专家浏览、返回滚动恢复、院方医院范围与号源保存。

一键校验：

```bash
npm run verify
```

### API 模式联调（给后端同学）

仓库内置零依赖 Mock API，按 `docs/API-CONTRACT.md` 实现了全部接口：

```bash
# 终端 1：Mock API（内存数据，重启恢复）
npm run mock

# 终端 2：前端以 API 模式运行
VITE_API_MODE=api VITE_API_BASE_URL=http://localhost:4188/api/v1 npm run dev
```

联调通过后，把 `VITE_API_BASE_URL` 换成 Spring Boot 地址即可，页面与样式不动。

API 模式下登录页会隐藏演示验证码、演示账号与一键进入入口；演示提示只会在
`VITE_API_MODE=demo` 时出现。生产构建建议从 `.env.production.example` 复制配置。

## 演示账号

机构端：

- 手机号：`13800000001`
- 验证码：`888888`

院方工作台：

- 入口：首页底部「院方工作台」或 `#/admin/login`
- 超级管理员：`admin / pkuih2026`
- 集团数据查看员（全量只读）：`observer / pkuih2026`
- 北京大学国际医院运营：`pkuih / pkuih2026`
- 深圳北医康复医院运营：`shenzhen / pkuih2026`
- 其他医院运营账号见 `src/constants/index.js`，统一密码 `pkuih2026`

## 已实现范围

- 机构手机号白名单登录、登录态持久化、企业资料完善、通知邮箱必填
- 首页附近医院推荐、定位失败时手动选城、医院全称下拉切换
- 首页“标准 / 大字体”字号切换，选择后全站生效并持久保存
- 专家库、专家详情、服务类型/梯队/科室/时令主题组合筛选；筛选切换栏独立吸顶
- 时令主题介绍页、月份主题、当前月份可约校验、非本月仅查看
- 讲座 / 健康咨询 / 1V1 报告解读三类到企服务
- 专家必选预约、整天号源、动态预约日期、可选时令主题
- 活动地址、场地名称、参与人群、预计人数与活动主题校验
- 我的预约、方案确认、方案修改、取消规则、地址更新、附件查看
- 提需、院方电话联系、资源匹配、机构基于匹配结果生成预约
- 院方接单自动成为项目负责人，方案制作、模版导入、推送文案复制
- 医院运营按医院隔离数据，超级管理员全量权限；集团数据查看员全量只读
- 专家、时令主题、整天号源、医院、机构白名单、运营账号配置
- 超级管理员可按医院切换管理范围，且不会改变机构端当前医院
- 机构字典统一维护，单位名称支持模糊搜索；医院地址可自动带出经纬度
- 专家履约地支持多选城市或整个省份；时令课题使用独立履约城市
- 全部履约地配置遵循“全国与省市互斥”：选择全国即清空具体地区
- 号源跨专家批量草稿、已预约下限校验、统一保存、跨年月份处理
- 展业海报公共素材与医院素材、二维码、下载和分享
- 安卓/微信边缘滑动返回、弹层下滑关闭、返回滚动位置恢复
- 页面静态路由加载，不显示路由进度条；专家列表统一使用缩略图

## 关键业务规则

- 专家是预约必选项；再次点击“选择”即可取消选择。
- 时令主题是预约可选项，只对应“讲座”，再次点击取消。
- 当前月份时令主题才可预约，非当前月份只开放查看。
- 专家履约地与课题履约地是两套范围，不能互相替代。
- 时令主题只展示覆盖当前城市的课题；当前城市无课题时不进入列表。
- 非当前月份的主题与课题只允许浏览，不展示可预约入口。
- 号源只配置到天，不区分上午/下午；数量不得低于当日已预约数。
- 专家可分别配置预约提前期与取消提前期，均为整数且取消提前期不能大于预约提前期。
- 大咖默认提前 30 天预约/取消；主任默认提前 14 天预约、7 天取消；专业医生均默认 7 天。
- 机构提交预约后不直接派单；院方接单后当前登录运营人员才成为项目对接人。
- 医院端预约详情在“期望日期”下方单独展示“预约医生”；提需匹配医生按“可匹配医生 / 不匹配医生”分段展示，不匹配医生仍可结合实际线下沟通选择履约。
- 新建提需必须明确选择具体履约医院，默认不选中医院且未选择时不可提交；历史遗留的集团企康办提需仍由超级管理员需求池兼容查看。
- 机构端提需在待联系、已联系、已匹配、已生成预约状态可取消；已关闭、已取消的提需不可再次取消。取消提需不自动取消已生成的正式预约，正式预约仍按自身取消规则处理；取消后医院端不再继续联系、匹配或关闭该提需。
- 系统至少保留一个启用的超级管理员，当前登录超管不能停用自己。
- 集团数据查看员可查看全部医院、项目、账号与配置，不能新增、编辑、保存或停用。
- 页面不展示价格、报价或费用。

## 数据存储

演示数据保存在浏览器本地：

- `localStorage` 前缀：`pku_vue_h6_`
- 字号偏好键：`pku_vue_h6_font_scale`（`standard` / `large`）
- 预约附件：IndexedDB `pku_vue_attachments`
- 附件格式：PDF / PPT / PPTX，单文件最大 20MB

清除站点数据后会重新写入演示种子数据。不同浏览器、不同设备之间不共享演示状态。

## 后端接入

当前版本默认可独立运行的静态交互 Demo。生产接入层已内置：

- `src/config/runtime.js`：读取 `VITE_API_MODE`、`VITE_API_BASE_URL` 等配置。
- `src/services/http.js`：统一超时、取消、错误码、CSRF、Cookie、请求 ID 与微信请求头。
- `src/services/endpoints.js`：Spring Boot REST 路径清单。
- `src/services/api.js`：登录、目录、预约、提需、院方配置的 DTO 调用方法。

复制 `.env.example` 为 `.env.local`，将 `VITE_API_MODE` 改为 `api` 并填写后端地址即可。
演示模式不会发起业务 API 请求，仍使用浏览器种子数据。

医院编辑页的“根据地址自动带出经纬度”支持高德 Web 服务：

```bash
VITE_AMAP_KEY=你的高德Web服务Key
```

未配置 Key 的演示环境会按内置医院地址或城市中心坐标兜底，仍可手动微调经纬度。
生产环境建议配置高德 Key，以地址级经纬度保证医院距离和推荐排序准确。

接口契约、字段级定义、错误码、状态机、权限矩阵与 store action 映射见：

- [技术交接与解压启动说明](docs/TECHNICAL-HANDOFF.md)
- [接口契约 API-CONTRACT.md](docs/API-CONTRACT.md)
- [后端接入说明](docs/BACKEND-INTEGRATION.md)
- [生产就绪与开发交接清单](docs/PRODUCTION-READINESS.md)

### 前后端分工

| 层 | 位置 | 说明 |
|---|---|---|
| 页面 / 组件 | `src/pages`、`src/components` | 只读 Pinia 缓存、调用 store action，不直接请求接口 |
| 状态与展示逻辑 | `src/stores` | 两种模式共用；API 模式下写操作返回 Promise |
| 远端适配 | `src/repositories/remote.js` | 接口编排、DTO 归一化、错误收敛 |
| 请求层 | `src/services/http.js` | 超时、取消、CSRF、Cookie、请求头、错误码 |
| 契约参考实现 | `mock-server/index.mjs` | 可运行的接口样例，Java 端可照此实现 |

## 部署

仓库已包含 `.github/workflows/deploy.yml`。推送到 `main` 后，GitHub Actions 会：

1. `npm ci`
2. `npm test`
3. 安装 Chromium 并执行 `npm run test:e2e`
4. `npm run build`
5. 发布 `dist` 到 GitHub Pages

首次部署需确认仓库 Pages 的 Build source 为 **GitHub Actions**。

部署子路径由 `VITE_BASE_PATH` 控制。GitHub Pages 默认 `/pku-vue/`；
独立域名根目录部署时在 `.env.production` 中设为 `/`。完整环境配置和 Nginx
示例见 [技术交接说明](docs/TECHNICAL-HANDOFF.md)。

## 目录

```text
src/
  components/        通用 UI、弹层、筛选与卡片
  composables/       边缘滑动返回等交互能力
  data/              演示种子、医院、专家、城市、时令主题
  layouts/           机构端与院方端外壳
  pages/             机构端页面
  pages/admin/       院方工作台页面
  repositories/      本地存储与远端数据仓库
  services/          请求层、接口定义、映射器、附件
  stores/            session / catalog / booking / ui
  utils/             日期、履约范围、图片与资源地址
mock-server/         零依赖 Mock API（接口契约参考实现）
tests/unit/          日期与履约规则单元测试
```

## 微信使用说明

- 不依赖微信公众号 OAuth，可直接发送 H5 链接到微信打开。
- 使用手机号验证码与浏览器登录态，不调用微信用户授权。
- 使用 Hash 路由，微信内刷新任意业务页不会出现 GitHub Pages 404。
- 页面采用移动优先布局；电脑浏览器打开时按居中的 H5 画布展示。
- 短信、邮件不接真实网关，只生成个性化文案并复制给院方自行发送。
- PDF 优先调用浏览器内置查看能力；PPT/PPTX 下载后用 WPS 或 PowerPoint 打开。

专家照片与简介来自北京大学国际医院公开资料，仅用于本项目演示；实际出讲专家、
排期与授权以院方最终确认为准。
