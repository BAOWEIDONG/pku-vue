# 文档索引

本目录是 `pku-vue` 的技术交付资料，供前端、后端、测试与运维接手使用。

| 文档 | 读者 | 用途 |
| --- | --- | --- |
| [README.md](../README.md) | 全体 | 项目范围、演示账号、本地启动、目录结构 |
| [TECHNICAL-HANDOFF.md](./TECHNICAL-HANDOFF.md) | 前端、运维 | 解压后启动、环境配置、生产构建、发布边界 |
| [API-CONTRACT.md](./API-CONTRACT.md) | 前端、后端、测试 | 接口、DTO、错误码、状态机与权限约定 |
| [BACKEND-INTEGRATION.md](./BACKEND-INTEGRATION.md) | 前端、后端 | Spring Boot 接入方式、数据流与模块边界 |
| [PRODUCTION-READINESS.md](./PRODUCTION-READINESS.md) | 项目经理、测试、运维 | 生产阻断项、验收清单、上线前必须完成的工作 |

推荐阅读顺序：

1. 先读根目录 `README.md`，确认项目范围与演示账号。
2. 按 `TECHNICAL-HANDOFF.md` 完成本地启动和依赖安装。
3. 前后端联调前，完整阅读 `API-CONTRACT.md`。
4. 正式排期前，由项目负责人和测试共同核对 `PRODUCTION-READINESS.md`。
