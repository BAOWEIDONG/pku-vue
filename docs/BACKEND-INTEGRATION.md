# Vue 前端与 Java / Spring Boot 后端接入说明

> 完整字段级约定、错误码、状态机与请求/响应示例见
> [接口契约（API-CONTRACT.md）](./API-CONTRACT.md)。
> 本文说明前端代码结构与接入步骤。

## 一分钟接入

```bash
# 1) 本地验证：启动内置 Mock API（零依赖，内存数据）
npm run mock

# 2) 以 API 模式启动前端
VITE_API_MODE=api VITE_API_BASE_URL=http://localhost:4188/api/v1 npm run dev
```

联调通过后，把 `VITE_API_BASE_URL` 换成 Spring Boot 服务地址即可，
页面、路由、样式、交互均无需改动。

## 目标

保留当前 Vue 页面、路由、交互与品牌样式不变，将 Pinia store 中的数据操作替换
为 REST 接口。页面组件不直接访问存储，也不直接拼接业务接口，迁移边界集中在
`src/stores`、`src/repositories` 与 `src/services`。

## 前端边界

| 模块 | 当前职责 | 后端接入后 |
|---|---|---|
| `session.js` | 机构/院方登录、账号、资料 | 登录、会话恢复、登出、账号管理 |
| `catalog.js` | 医院、专家、时令、号源、筛选 | bootstrap、目录查询、配置写接口 |
| `booking.js` | 预约、提需、方案、推送、日志 | 订单状态机、提需、方案、附件元数据 |
| `storage.js` | localStorage 持久化 | 可保留少量 UI 偏好，不存业务真相 |
| `attachments.js` | IndexedDB 附件 | 对象存储预签名上传与短时下载地址 |
| `ui.js` | Toast、确认框 | 不变 |

建议保留 store action 名称，只替换内部实现。这样页面层无需改动。

## 统一请求约定

- API 前缀：`/api/v1`
- 编码：`application/json; charset=utf-8`
- 时区：`Asia/Shanghai`
- 日期：`YYYY-MM-DD`
- 时间戳：ISO 8601 带时区
- 登录：推荐 HttpOnly Cookie；H5 不持久化长期 token
- 请求头：`X-Request-Id`、`X-Client-Version`、`X-Client-Platform`
- 创建预约：增加 `Idempotency-Key`
- 写操作失败必须返回明确业务错误码，前端只展示 `message`

统一响应：

```json
{
  "code": 0,
  "message": "ok",
  "data": {},
  "requestId": "req-20261127-001"
}
```

## 前端 API 接入层

生产接口配置位于 `.env.local`：

```bash
VITE_API_MODE=api
VITE_API_BASE_URL=https://api.example.com/api/v1
VITE_AUTH_MODE=cookie
VITE_API_TIMEOUT_MS=15000
VITE_CLIENT_VERSION=20261127-1
```

前端调用入口：

```js
import {
  authApi,
  catalogApi,
  appointmentApi,
  demandApi,
  adminApi
} from "@/services/api";
```

`http.js` 已统一处理：

- `credentials: include` 与 Cookie 会话。
- `X-XSRF-TOKEN` 自动读取与 403 刷新重试。
- `X-Request-Id`、`X-Client-Version`、`X-Client-Platform`。
- 微信环境自动附加 `X-WeChat-Version`。
- 超时、取消、网络错误、业务错误码统一转换为 `ApiError`。
- 预约创建自动附加 `Idempotency-Key`。

演示模式 `VITE_API_MODE=demo` 不调用以上业务接口；切换 `api` 后，后端只需按本文件
路径与 DTO 实现，页面组件与品牌 UI 不需要改动。

### 数据流（API 模式）

```text
页面组件（同步读取 Pinia 缓存）
   ↑
Pinia store（session / catalog / booking）
   ↓ 仅 API 模式
src/repositories/remote.js（DTO 归一化 + 错误收敛）
   ↓
src/services/api.js → http.js → Spring Boot
```

- 启动：`session.hydrate()` → `catalog.hydrateApi()` → 已登录时 `booking.hydrateApi()`。
- 写入：调用接口 → 用服务端返回值覆盖缓存 → 页面 computed 自动刷新。
- 演示模式：相同 action 直接操作 localStorage，逻辑与文案完全一致，
  因此页面里统一写成 `await store.action()`，两种模式都能工作。
- 字段兼容：`camelize()` 自动把 `snake_case` 转成 camelCase；
  `listOf()` 兼容 `items / records / list / content / rows` 与 MyBatis-Plus `Page<T>`。

### 本版本选择「服务端为准」的原因

预约、号源、取消窗口等规则必须由服务端裁决。V1 采用“写后以服务端返回覆盖缓存”，
避免前后端各写一套规则导致状态不一致；后续若需要更快的交互反馈，
可在 `remote.js` 外层加乐观更新与回滚，store 与页面无需修改。

## 核心接口

### 登录与资料

| 方法 | 路径 | 说明 |
|---|---|---|
| POST | `/auth/institution/sms-code` | 校验手机号白名单并发送验证码 |
| POST | `/auth/institution/login` | 机构登录 |
| POST | `/auth/admin/login` | 院方登录 |
| GET | `/auth/session` | 恢复登录态并返回角色、医院范围、资料完成度 |
| POST | `/auth/logout` | 退出 |
| PATCH | `/institution/profile` | 完善企业资料 |

服务端必须校验：

- 机构手机号存在且启用。
- `contactPhone` 为 11 位手机号，`email` 必填。
- 院方账号必须已分配、已启用并绑定医院。
- 每次会话恢复都重新检查账号启用状态。
- 院方角色固定为 `superadmin / viewer / operator`。`viewer`（集团数据查看员）
  与超级管理员拥有相同查询范围，但所有写接口必须返回
  `403 READONLY_ACCOUNT`，不能只依赖前端隐藏按钮。

### 基础目录

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/bootstrap` | 医院、专家、时令主题、城市字典 |
| GET | `/hospitals` | 医院列表，含地址、电话、经纬度 |
| GET | `/experts` | 专家分页查询与筛选 |
| GET | `/experts/:id` | 专家详情 |
| GET | `/themes` | 医院月份主题 |
| GET | `/themes/:id` | 主题详情、课题、专家、覆盖城市 |

专家 DTO 建议：

```json
{
  "id": "elite-01",
  "name": "梁军",
  "gender": "neutral",
  "tier": "elite",
  "hospitalId": "pkuih",
  "hospitalName": "北京大学国际医院",
  "dept": "肿瘤",
  "deptTitle": "党委书记、执行院长",
  "services": ["讲座", "1V1报告解读"],
  "coverageCities": ["全国"],
  "specialty": "消化道肿瘤的综合及个体化治疗",
  "intro": "专家简介与履历",
  "leadDays": 30,
  "cancelDays": 30,
  "photoCardUrl": "https://cdn.example.com/card.webp",
  "photoDetailUrl": "https://cdn.example.com/detail.webp",
  "published": true
}
```

## 号源规则

号源的主键维度为：

```text
expertId + date(YYYY-MM-DD) + hospitalId
```

不设置上午/下午字段。后端保存时应校验：

- `capacity >= bookedCount`。
- `date >= today + expert.leadDays`。
- `expert.leadDays` 与 `expert.cancelDays` 均为整数，且 `cancelDays <= leadDays`。
- 医院运营只能修改 `hospitalId` 与账号授权医院一致的数据。
- 批量保存需事务化，并返回每个专家/日期最终值。
- 建议增加 `version` 字段做乐观锁，避免多个运营同时覆盖。

前端对应 action：

```text
catalog.saveSlotDrafts()
catalog.batchSlots()
catalog.setSlot()
catalog.availableDatesForExpert()
```

## 预约状态机

```text
pending（待接单）
  -> planning（方案制作）
  -> review（待机构确认）
  -> revision（机构申请修改）
  -> review（院方重新提交）
  -> confirmed（已确认）
  -> completed（已完成）

任意允许取消的状态 -> cancelled
```

规则：

- 提交预约只创建订单，不直接指定项目负责人。
- 院方接单时写入当前登录账号的 `username/name/phone`。
- 机构只能确认、修改、取消自己的预约。
- 医院运营只能操作本院预约；超级管理员可操作全部。
- 方案每次更新写 `planUpdatedAt`，旧推送复制记录自动失效。
- 取消时间校验以活动日期与当前日期计算整天差。
- 取消窗口优先读取预约快照 `cancelDays`；缺失时回退专家当前配置，再回退梯队默认值。

接口建议：

| 方法 | 路径 | 说明 |
|---|---|---|
| POST | `/appointments` | 创建预约 |
| GET | `/appointments/mine` | 机构预约列表 |
| GET | `/appointments/:id` | 预约详情 |
| POST | `/appointments/:id/accept` | 院方接单 |
| PUT | `/appointments/:id/plan` | 保存草稿/提交方案 |
| POST | `/appointments/:id/confirm` | 机构确认 |
| POST | `/appointments/:id/revision` | 机构申请修改 |
| PATCH | `/appointments/:id/location` | 机构更新场地与地址 |
| POST | `/appointments/:id/cancel` | 取消 |
| POST | `/appointments/:id/complete` | 院方完成 |
| PATCH | `/appointments/:id/internal-note` | 院方内部备注 |

## 提需状态机

```text
pending（待联系）
  -> contacted（已联系）
  -> matched（已匹配）
  -> converted（已生成预约）

pending / contacted / matched -> closed（关闭）
pending / contacted / matched / converted -> cancelled（机构取消）
cancelled -> 终止，不可继续联系、匹配、关闭或生成预约
```

提需不是重新抢公开号源。院方匹配后，机构基于匹配结果生成正式预约，该预约使用
协调号源，不应再次校验公开号源余量。正式后端需记录：

- `matchedDoctorId`
- `matchedDate`
- `matchedHospitalId`
- `operator`
- `convertedAppointmentId`

新建提需必须选择启用中的目标医院，服务端统一写入
`targetType=hospital` 与 `targetHospitalId`，缺失时返回
`400 / TARGET_HOSPITAL_REQUIRED`。历史遗留的集团企康办需求
（`targetType=group`）仍只允许超级管理员访问。

机构取消提需必须校验提需归属，允许待联系、已联系、已匹配、已生成预约状态取消；
已关闭、已取消的提需不可取消。取消只关闭提需档案，不得联动取消已经生成的正式预约；
`convertedAppointmentId` 与预约状态保持不变。正式预约的取消仍由
`POST /appointments/:id/cancel` 按预约取消规则独立处理。

提需取消后进入医院端处理终止状态，医院运营不得继续联系、匹配、关闭或生成预约，
接口必须返回 `409 / DEMAND_CANCELLED`，不能只依赖前端隐藏按钮。

## 权限矩阵

| 能力 | 超级管理员 | 集团数据查看员 | 医院运营 |
|---|---:|---:|---:|
| 查看全部医院 | 是 | 是 | 否 |
| 维护本院专家 | 是 | 否 | 是 |
| 维护本院号源 | 是 | 否 | 是 |
| 接单/方案/完成 | 是 | 否 | 本院 |
| 提需池 | 全部 | 全部只读 | 本院，不含历史集团企康办 |
| 医院资料 | 是 | 否 | 否 |
| 医院运营账号 | 是 | 否 | 否 |
| 机构白名单 | 是 | 否 | 否 |
| 操作日志 | 是 | 是 | 否 |
| 平台公共海报 | 是 | 否 | 否 |
| 本院海报 | 是 | 否 | 是 |

前端隐藏按钮不能代替后端鉴权。每个资源请求都必须校验医院归属。
海报上传在前端会按目标体积迭代压缩，最终图片不超过 `2MiB`；后端保存时仍需校验
MIME、文件头和实际体积，避免绕过前端直接写入超大图片。

号源、专家、时令课题等所有履约地字段统一遵循“全国与省市互斥”：
保存时若包含 `全国`，服务端应把数组收敛为 `["全国"]`；写入具体省市时移除
`全国`。该规则同时适用于专家 `coverageCities` 与课题 `coverageLabels`。

## 附件

Demo 使用 IndexedDB 保存文件内容。生产环境建议：

1. 前端向 `POST /attachments/presign` 获取预签名上传地址。
2. 直传对象存储。
3. 后端保存附件元数据并绑定预约。
4. 下载时获取短时签名 URL。
5. 服务端校验 MIME、扩展名、20MB 限制与病毒扫描结果。

附件只允许预约所属机构与对应医院运营/超级管理员访问。

## 推送通知

当前不调用真实短信或邮件网关。后端只需持久化复制行为：

```json
{
  "appointmentId": "BD-001",
  "channel": "sms",
  "recipient": "13800000001",
  "contentSnapshot": "个性化文案",
  "planUpdatedAt": "2026-11-27T10:00:00+08:00",
  "operatorId": "pkuih",
  "copiedAt": "2026-11-27T10:03:00+08:00"
}
```

方案更新时间变化后，旧记录视为失效，页面重新提示“待复制推送”。

## 上线检查

- 后端以资源归属校验医院权限，不能信任前端 `hospitalId`。
- 预约创建接口支持幂等键。
- 号源批量保存事务化并有版本冲突处理。
- 取消时间、预约提前期、服务类型与履约城市由服务端复验。
- 机构通知邮箱必填。
- 附件使用短时签名 URL，不暴露存储路径。
- 登录 Cookie 使用 `HttpOnly; Secure; SameSite=Lax`。
- 操作日志记录操作人、角色、医院、资源 ID 与时间。
- 生产环境配置 CORS 白名单、限流、验证码防刷和审计。
