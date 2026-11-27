# Vue 前端与 Java / Spring Boot 后端接入说明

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
```

提需不是重新抢公开号源。院方匹配后，机构基于匹配结果生成正式预约，该预约使用
协调号源，不应再次校验公开号源余量。正式后端需记录：

- `matchedDoctorId`
- `matchedDate`
- `matchedHospitalId`
- `operator`
- `convertedAppointmentId`

集团企康办需求（`targetType=group`）只允许超级管理员访问。

## 权限矩阵

| 能力 | 超级管理员 | 医院运营 |
|---|---:|---:|
| 查看全部医院 | 是 | 否 |
| 维护本院专家 | 是 | 是 |
| 维护本院号源 | 是 | 是 |
| 接单/方案/完成 | 是 | 本院 |
| 提需池 | 全部 | 本院，不含集团企康办 |
| 医院资料 | 是 | 否 |
| 医院运营账号 | 是 | 否 |
| 机构白名单 | 是 | 否 |
| 操作日志 | 是 | 否 |
| 平台公共海报 | 是 | 否 |
| 本院海报 | 是 | 是 |

前端隐藏按钮不能代替后端鉴权。每个资源请求都必须校验医院归属。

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
