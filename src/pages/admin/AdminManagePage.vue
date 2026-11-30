<template>
  <div class="screen admin-manage-page">
    <PageHeader
      title="运营配置"
      eyebrow="专家 · 号源 · 主题 · 物料"
      subtitle="当前账号只能维护授权医院范围内的数据"
      :back="false"
    />
    <section class="manage-hero section-gutter">
      <span><AppIcon name="building" :size="25" /></span>
      <div>
        <small>当前管理范围</small>
        <strong>{{ hospitalLabel }}</strong>
        <p>
          {{ session.isAdminViewer
            ? "集团数据查看员可查看全部配置，不能新增、编辑或保存"
            : session.isSuperadmin
              ? "超级管理员可维护全部医院"
              : "仅可维护本院专家、号源与预约" }}
        </p>
      </div>
    </section>
    <section class="manage-grid section-gutter">
      <RouterLink v-for="item in items" :key="item.to" :to="item.to">
        <span :class="`is-${item.tone}`"><AppIcon :name="item.icon" :size="22" /></span>
        <strong>{{ item.label }}</strong>
        <p>{{ item.desc }}</p>
        <AppIcon name="chevronRight" :size="16" />
      </RouterLink>
    </section>
  </div>
</template>

<script setup>
import { computed } from "vue";
import { useCatalogStore } from "@/stores/catalog";
import { useSessionStore } from "@/stores/session";
import { usePageScroll } from "@/composables/usePageScroll";
import AppIcon from "@/components/AppIcon.vue";
import PageHeader from "@/components/PageHeader.vue";

defineOptions({ name: "AdminManage" });
usePageScroll("AdminManage");

const session = useSessionStore();
const catalog = useCatalogStore();
const hospitalLabel = computed(
  () =>
    catalog.hospitalById(session.adminHospitalId)?.name ||
    (session.hasGlobalAdminScope ? "集团企康办 · 全部医院" : "未绑定医院")
);
const items = computed(() => {
  const base = [
    { label: "号源日历", desc: "按专家和整天日期配置数量", icon: "calendar", tone: "blue", to: "/admin/slots" },
    { label: "专家管理", desc: "维护本院专家与服务类型", icon: "users", tone: "green", to: "/admin/experts" },
    { label: "时令主题", desc: "配置月份课题与覆盖城市", icon: "sparkles", tone: "amber", to: "/admin/themes" },
    { label: "方案模版", desc: "标准活动方案一键导入", icon: "file", tone: "purple", to: "/admin/templates" },
    { label: "展业海报", desc: "上传本院宣传物料", icon: "image", tone: "orange", to: "/admin/marketing" },
    { label: "账号管理", desc: "查看本院运营团队", icon: "user", tone: "blue", to: "/admin/accounts" }
  ];
  if (!session.hasGlobalAdminScope) return base;
  return [
    ...base.filter((item) => item.to !== "/admin/accounts"),
    { label: "医院与账号", desc: "维护医院资料并分配运营账号", icon: "hospital", tone: "green", to: "/admin/hospitals" },
    { label: "机构白名单", desc: "配置机构登录手机号", icon: "building", tone: "purple", to: "/admin/institutions" },
    { label: "操作日志", desc: "查看平台操作留痕", icon: "history", tone: "amber", to: "/admin/logs" }
  ];
});
</script>
