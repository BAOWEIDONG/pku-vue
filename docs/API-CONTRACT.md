# 前端 ↔ 后端接口契约（V1.0）

本文档是 `pku-vue` 前端与 Java / Spring Boot 后端的**唯一接口约定**。
`mock-server/index.mjs` 是本契约的可执行参考实现，本地可直接启动验证。

## 1. 基本约定

| 项目 | 约定 |
|---|---|
| Base Path | `/api/v1` |
| 编码 | `application/json; charset=utf-8` |
| 时区 | `Asia/Shanghai` |
| 日期 | `YYYY-MM-DD` |
| 时间戳 | ISO 8601 带时区，如 `2026-11-28T10:00:00+08:00` |
| 鉴权 | HttpOnly Cookie（推荐）或 Bearer Token |
| 分页 | 可选，前端兼容 `items / records / list / content / rows` |
| 字段命名 | camelCase 优先；snake_case 前端会自动转换 |

成功响应：

```json
{ "code": 0, "message": "ok", "data": {} }
```

失败响应（HTTP 状态码同时表达语义）：

```json
{ "code": "SLOT_FULL", "message": "所选日期号源已约满，请重新选择。", "data": null }
```

前端只展示 `message`，业务分支依赖 `code`。`code` 同时支持字符串与数字。

### 请求头（前端自动附带）

| Header | 说明 |
|---|---|
| `X-Request-Id` | 每次请求唯一，便于链路排查 |
| `X-Client-Version` | 前端构建版本 |
| `X-Client-Platform` | `wechat` / `browser` |
| `X-WeChat-Version` | 微信内置浏览器版本，非微信环境不发送 |
| `X-XSRF-TOKEN` | Cookie 鉴权下的 CSRF Token |
| `Idempotency-Key` | 仅创建预约，重复提交需返回同一订单 |

### 错误码建议

| code | HTTP | 场景 |
|---|---|---|
| `UNAUTHORIZED` | 401 | 会话失效 |
| `FORBIDDEN` | 403 | 越权访问其他医院资源 |
| `READONLY_ACCOUNT` | 403 | 集团数据查看员尝试执行写操作 |
| `ACCOUNT_NOT_OPEN` | 403 | 机构手机号未开通白名单 |
| `ACCOUNT_DISABLED` | 403 | 院方账号已停用 |
| `CODE_INVALID` | 400 | 验证码错误 |
| `STATUS_INVALID` | 409 | 状态机不允许该操作 |
| `SLOT_FULL` | 409 | 号源不足 |
| `CANCEL_WINDOW` | 409 | 超出可取消时间 |
| `VALIDATION_ERROR` | 422 | 字段校验失败，`data` 返回字段级错误 |

## 2. 登录与会话

### POST `/auth/institution/sms-code`

```json
{ "phone": "13800000001" }
```

服务端校验：手机号存在于机构白名单且 `active=true`，否则返回 `ACCOUNT_NOT_OPEN`。
上线时接入真实验证码服务，并做频率限制（同号 60s、同 IP 10 次/小时）。

### POST `/auth/institution/login`

```json
{ "phone": "13800000001", "code": "888888" }
```

```json
{
  "code": 0,
  "data": {
    "user": {
      "phone": "13800000001",
      "name": "王经理",
      "orgName": "平安产险北京分公司",
      "orgType": "保险公司",
      "title": "客户经理",
      "contactPhone": "13800000001",
      "email": "wang@example.com",
      "province": "北京",
      "city": "北京",
      "profileCompleted": true
    },
    "profileCompleted": true
  }
}
```

`profileCompleted=false` 时前端强制跳转「完善企业资料」。
`contactPhone` 默认等于登录手机号，但允许修改。

### POST `/auth/admin/login`

```json
{ "username": "pkuih", "password": "pkuih2026" }
```

```json
{
  "data": {
    "account": {
      "username": "pkuih",
      "name": "周老师",
      "phone": "13811112222",
      "role": "operator",
      "hospitalId": "pkuih",
      "active": true
    }
  }
}
```

`role` 固定三种：`superadmin` / `viewer` / `operator`。**不下发密码**。

- `superadmin`：超级管理员，全部查看与写权限。
- `viewer`：集团数据查看员，拥有与超级管理员相同的全局查看范围，但所有写接口必须返回
  `403 READONLY_ACCOUNT`。
- `operator`：医院运营 / 项目负责人，仅能查看和操作绑定医院数据。

### GET `/auth/session`

用于刷新页面后恢复登录态：

```json
{ "data": { "role": "client", "user": { ... }, "profileCompleted": true } }
{ "data": { "role": "admin", "admin": { ... } } }
{ "data": { "role": null } }
```

> 匿名访问请返回 **200 + `role: null`**，不要返回 401，避免浏览器控制台报错。

### POST `/auth/logout`

清理服务端会话与 Cookie。前端 401 时只清理本地态，不会重复调用登出。

### PATCH `/institution/profile`

字段：`name`、`orgName`、`orgType`、`contactPhone`、`email`、`title`、`note`。

服务端必校验：

- `contactPhone` 为 11 位手机号。
- `email` 必填且格式合法。
- `province` / `city` 由前端首页定位或城市选择决定，不由用户手填。

## 3. 目录数据（医院 / 专家 / 时令主题 / 号源）

### GET `/bootstrap`

一次性返回首屏所需数据，前端启动调用一次并缓存在内存：

```json
{
  "data": {
    "hospitals": [
      {
        "id": "pkuih",
        "name": "北京大学国际医院",
        "short": "国际医院",
        "province": "北京",
        "city": "北京",
        "address": "北京市昌平区中关村生命科学园生命园路1号",
        "phone": "010-69007777",
        "lat": 40.100755,
        "lng": 116.263899,
        "active": true
      }
    ],
    "experts": [ /* 见 3.1 */ ],
    "themes": [ /* 见 3.2 */ ],
    "seasonal": [ /* 12 个月时令文案 */ ],
    "slots": [
      { "expertId": "elite-01", "date": "2026-12-12", "capacity": 2, "remaining": 1 }
    ]
  }
}
```

`slots` 也兼容 `{ "expertId": { "2026-12-12": 2 } }` 的 Map 结构；
**推荐数组 + `remaining`**，避免客户端根据本地预约数推算余量。

### 3.1 专家 DTO

```json
{
  "id": "elite-01",
  "name": "梁军",
  "gender": "male",
  "tier": "elite",
  "hospitalId": "pkuih",
  "hospitalName": "北京大学国际医院",
  "dept": "肿瘤",
  "deptTitle": "党委书记、执行院长",
  "services": ["讲座", "1V1报告解读"],
  "coverageCities": ["北京", "天津"],
  "specialty": "消化道肿瘤的综合及个体化治疗",
  "intro": "专家简介与履历",
  "leadDays": 30,
  "cancelDays": 30,
  "photoCard": "https://cdn.example.com/card.webp",
  "photoDetail": "https://cdn.example.com/detail.webp",
  "profileUrl": "https://www.pkuih.edu.cn/...",
  "published": true
}
```

约束：

- `tier`：`elite`（大咖，提前 30 天）/ `director`（主任，14 天）/ `specialist`（专业，7 天）。
- `leadDays`：预约提前期，正整数，不得低于梯队最低预约期；支持自由填写，不限制为固定枚举。
- `cancelDays`：取消号源提前期，正整数，不得低于梯队最低取消期，且不得大于
  `leadDays`。创建预约时写入预约快照，后续专家配置调整不改变历史预约的取消规则。
- `services` 枚举固定为 `讲座`、`健康咨询`、`1V1报告解读`，前端展示名分别为
  「健康讲座」「健康咨询」「1V1报告解读」。
- `gender`：`male` / `female` / `neutral`，缺省使用中性医疗头像。
- `profileUrl` 为空时前端不展示官网入口（并非所有专家都有官网页）。
- `published=false` 的专家不出现在机构端。
- `coverageCities` 中 `全国` 与具体省市互斥：包含 `全国` 时服务端必须收敛为
  `["全国"]`；添加具体省市时自动移除 `全国`。时令课题的 `coverageLabels`
  使用同一规则。

### 3.2 时令主题 DTO

```json
{
  "id": "theme-pkuih-12",
  "hospitalId": "pkuih",
  "month": 12,
  "season": "（大雪·冬至） 冬令进补·护心养阳月",
  "focus": "心脑血管高危期 · 慢病越冬",
  "diseases": "急性脑卒中与房颤、高血压与血脂异常……",
  "industries": "能源/化工/交通/物流/金融/退休/制造业",
  "image": "assets/themes/theme-12.jpg",
  "intro": "本月时令聚焦……",
  "coverageLabels": ["北京/京外"],
  "expertIds": ["elite-02"],
  "topics": [
    {
      "id": "theme-pkuih-12-1",
      "dept": "心血管",
      "title": "高血压、高血脂防治",
      "expertId": "elite-02",
      "professionalTitle": "副院长",
      "coverageLabels": ["北京/京外"],
      "active": true
    }
  ]
}
```

关键规则：

- 时令主题只对应**讲座**服务。
- **课题履约地**独立于专家日常履约地，由 `topics[].coverageLabels` 决定。
- `北京/京外`、`山东省内、省外` 表示可覆盖全国（前端按此解析）。
- 非当前月份的主题**只读**，前端禁用预约。

### 3.3 号源

- 维度：`expertId + date`，**只到天，不分上午/下午**。
- 可约日期起点 = `today + expert.leadDays`。
- 保存时服务端必须保证 `capacity >= bookedCount`。

#### PUT `/slots/batch`

```json
{
  "slots": [
    { "expertId": "elite-01", "date": "2026-12-12", "capacity": 2 }
  ]
}
```

```json
{ "data": { "slots": [ { "expertId": "elite-01", "date": "2026-12-12", "capacity": 2, "remaining": 2 } ] } }
```

返回体用于刷新前端日历，避免“保存后数字没变”。
建议加 `version` 字段做乐观锁，批量写入放在同一事务。

## 4. 预约状态机

```text
pending（待接单）
   → planning（方案制作）
   → review（方案待确认）
   → revision（申请修改）→ review
   → confirmed（已确认）
   → completed（已完成）
任意可取消状态 → cancelled
```

规则：

1. 机构提交预约**不指派**项目负责人，`projectOwner=null`。
2. 院方点击「接单」时，服务端写入当前登录运营的 `username/name/phone`。
3. 方案每次更新刷新 `planUpdatedAt`，旧的推送复制记录自动失效。
4. 已确认订单院方仍可修改方案，提交后回到 `review`，机构端必须重新出现「确认方案」。
5. 取消窗口读取预约快照 `appointment.cancelDays`；旧数据缺失时依次回退
   `expert.cancelDays`、梯队默认值（`elite` 30 天，`director` / `specialist` 7 天）。
6. 机构申请修改：30 天周期订单院方接单后不可改；14 天周期仅 1 次。

### 接口清单

| 方法 | 路径 | 角色 | 说明 |
|---|---|---|---|
| GET | `/appointments` | 全部 | 按会话自动限定数据范围 |
| POST | `/appointments` | 机构 | 创建预约，支持 `demandId` |
| GET | `/appointments/:id` | 全部 | 详情 |
| POST | `/appointments/:id/accept` | 院方 | 接单并绑定项目负责人 |
| PUT | `/appointments/:id/plan` | 院方 | 保存草稿 / 提交方案 |
| POST | `/appointments/:id/confirm` | 机构 | 确认方案 |
| POST | `/appointments/:id/revisions` | 机构 | 申请修改 |
| PATCH | `/appointments/:id/location` | 机构 | 更新场地与地址 |
| POST | `/appointments/:id/cancel` | 机构 | 取消 |
| POST | `/appointments/:id/complete` | 院方 | 标记完成 |
| PATCH | `/appointments/:id/internal-note` | 院方 | 内部备注 |

创建预约请求体：

```json
{
  "serviceType": "讲座",
  "hospitalId": "pkuih",
  "doctorId": "director-11",
  "date": "2026-12-12",
  "activityTheme": "企业员工健康守护专题",
  "participants": "企业员工",
  "estimatedPeople": 60,
  "province": "北京",
  "city": "北京",
  "venueName": "总部大楼 3 层报告厅",
  "address": "北京市海淀区科学院南路 6 号",
  "clientNote": "",
  "topicId": "theme-pkuih-12-1",
  "topicTitle": "高血压、高血脂防治",
  "themeMonth": 12
}
```

必填校验（服务端复验）：`serviceType`、`doctorId`、`date`、`activityTheme`、
`participants`、`estimatedPeople > 0`、`province`、`city`、`address`。

服务端还需校验：

- 专家 `published=true` 且提供该 `serviceType`。
- 专家履约地覆盖活动城市。
- 时令主题属于该医院、该月份，且课题覆盖活动城市。
- 号源余量 > 0（`demandId` 转换的协调号源除外）。
- `Idempotency-Key` 重复请求返回同一订单。

方案 DTO：

```json
{
  "activityTheme": "企业员工健康守护专题",
  "time": "全天",
  "location": "总部大楼 3 层报告厅",
  "address": "北京市海淀区科学院南路 6 号",
  "outline": "1. 开场……",
  "agenda": "09:00-11:30 讲座",
  "team": "院方项目负责人、专家助理",
  "notes": "",
  "attachments": [
    { "fileId": "file-001", "name": "方案.pdf", "size": 1048576, "type": "application/pdf" }
  ],
  "draft": false
}
```

## 5. 提需（机构发起 → 院方跟进）

| 方法 | 路径 | 角色 |
|---|---|---|
| GET | `/demands` | 全部（按会话限定） |
| POST | `/demands` | 机构 |
| POST | `/demands/:id/contact` | 院方 |
| POST | `/demands/:id/match` | 院方 |
| POST | `/demands/:id/cancel` | 机构（仅本人提需） |
| POST | `/demands/:id/close` | 院方 |

```text
pending（待联系）→ contacted（已联系）→ matched（已匹配）→ converted（已生成预约）
pending / contacted / matched → closed
pending / contacted / matched / converted → cancelled（机构取消）
cancelled → 终止，不可继续联系、匹配、关闭或生成预约
```

- 新建提需必须提交启用中的 `targetHospitalId`，服务端统一写入 `targetType=hospital` 并进入目标医院运营池；缺失或无效时返回 `400 / TARGET_HOSPITAL_REQUIRED`。
- 历史遗留的 `targetType=group`（集团企康办）数据只进入超级管理员池，不作为新建接口的可选目标。
- 匹配后机构基于 `matched` 生成正式预约：**使用协调号源，不再校验公开号源余量**。
- 服务端需在同一事务内写预约 + 回写 `demand.convertedAppointmentId`。
- 机构可取消待联系、已联系、已匹配、已生成预约状态的本人提需；已关闭、已取消的提需不可取消，服务端分别返回 `409 / DEMAND_CLOSED` 或以幂等方式返回原提需。
- 取消时，服务端校验提需归属后写入 `status=cancelled`、`cancelReason`、`cancelledBy` 与 `cancelledAt`；已生成的 `convertedAppointmentId` 及对应正式预约保持不变，不联动取消预约。
- `cancelled` 是医院端处理流程的终止状态。医院运营不得再对该提需执行联系、匹配或关闭操作，接口返回 `409 / DEMAND_CANCELLED`。

## 6. 方案模版 / 海报 / 通知

| 方法 | 路径 | 权限 |
|---|---|---|
| GET/POST/PUT/DELETE | `/plan-templates[/:id]` | 院方 |
| GET/POST/PUT/DELETE | `/marketing/posters[/:id]` | 超级管理员=公共；医院运营=本院 |
| GET | `/notifications` | 院方 |
| POST | `/notifications` | 院方（记录推送复制行为） |

海报图片由前端统一压缩为 JPEG，单张解码后不超过 `2MiB`；服务端仍需再次校验图片类型与体积。

```json
{
  "appointmentId": "BD-001",
  "channel": "sms",
  "recipient": "13800000001",
  "contentSnapshot": "王经理您好，……",
  "planUpdatedAt": "2026-11-28T10:00:00+08:00"
}
```

本版本**不真实发送**短信 / 邮件，只记录「已复制推送内容」。

## 7. 附件

| 方法 | 路径 | 说明 |
|---|---|---|
| POST | `/files/presign` | 获取直传地址 |
| GET | `/files/:id/url` | 获取短时下载地址 |

```json
// 请求
{ "fileName": "方案.pdf", "contentType": "application/pdf", "size": 1048576 }
// 响应
{
  "fileId": "file-001",
  "uploadUrl": "https://oss.example.com/put/...",
  "method": "PUT",
  "headers": { "Content-Type": "application/pdf" },
  "publicUrl": ""
}
```

限制：PDF / PPT / PPTX，单文件 ≤ 20MB。服务端必须校验 MIME、扩展名与大小。

## 8. 权限矩阵

| 能力 | 超级管理员 | 集团数据查看员 | 医院运营 |
|---|---:|---:|---:|
| 查看全部医院数据 | 是 | 是 | 否 |
| 维护本院专家 / 号源 / 主题 | 是 | 否 | 是 |
| 接单 / 方案 / 完成 | 全部 | 否 | 本院 |
| 历史集团企康办需求 | 是 | 是 | 否 |
| 医院资料 / 运营账号 / 机构白名单 | 是 | 否 | 否 |
| 查看运营账号与操作日志 | 是 | 是 | 否 |
| 配置平台账号 / 只读查看员 | 是 | 否 | 否 |
| 查看官方海报 | 是 | 是 | 是 |
| 维护官方海报 | 是 | 否 | 否 |
| 维护本院海报 | 是 | 否 | 是 |

**前端隐藏按钮不等于鉴权**，每个资源请求都必须校验归属。

## 9. 前端调用位置

页面组件不直接访问接口，全部经 Pinia store：

| Store action | 接口 |
|---|---|
| `session.sendCode / loginClient / loginAdmin` | 认证 |
| `session.hydrate` | `GET /auth/session` |
| `session.updateProfile` | `PATCH /institution/profile` |
| `session.saveAdminAccount / saveInstitutionAccount` | 账号管理 |
| `catalog.hydrateApi` | `GET /bootstrap` |
| `catalog.saveExpert / saveTheme / saveHospital` | 配置写接口 |
| `catalog.saveSlotDrafts / batchSlots / setSlot` | `PUT /slots/batch` |
| `booking.hydrateApi` | 预约 / 提需 / 模版 / 海报 / 通知 |
| `booking.createAppointment` | `POST /appointments` |
| `booking.acceptAppointment / savePlan / confirmPlan / requestRevision / cancelAppointment / completeAppointment / saveInternalNote / updateAppointmentAddress` | 预约状态机 |
| `booking.createDemand / contactDemand / matchDemand / cancelClientDemand / closeDemand / convertDemandToAppointment` | 提需 |
| `booking.markPushCopied` | `POST /notifications` |

## 10. 本地联调

```bash
# 终端 1：启动 Mock API（内存数据，重启恢复）
npm run mock

# 终端 2：以 API 模式启动前端
VITE_API_MODE=api VITE_API_BASE_URL=http://localhost:4188/api/v1 npm run dev
```

Mock 账号：

- 机构：`13800000001` / `888888`
- 超级管理员：`admin` / `pkuih2026`
- 国际医院运营：`pkuih` / `pkuih2026`
- 集团数据查看员：`observer` / `pkuih2026`

## 11. 上线检查清单

- [ ] Cookie：`HttpOnly; Secure; SameSite=Lax`，会话 30 分钟无操作过期
- [ ] 预约创建支持 `Idempotency-Key`
- [ ] 号源批量保存事务化 + 版本冲突提示
- [ ] 服务端复验取消窗口、提前期、服务类型、履约城市、主题月份
- [ ] 机构邮箱必填、手机号白名单启用状态每次会话复查
- [ ] 附件短时签名 URL，病毒扫描，20MB 限制
- [ ] 所有写接口记录操作日志（操作人、角色、医院、资源 ID、时间）
- [ ] CORS 白名单、限流、验证码防刷
