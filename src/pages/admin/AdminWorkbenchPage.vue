<template>
  <div class="screen admin-workbench">
    <section class="admin-welcome">
      <div>
        <span>{{ greeting }}</span>
        <h1>{{ session.currentAdmin?.name }}，欢迎回来</h1>
        <p>{{ hospitalLabel }} · {{ roleLabel }}</p>
      </div>
      <span class="admin-welcome__date">{{ todayLabel }}</span>
    </section>
    <section class="admin-metric-grid section-gutter">
      <RouterLink
        v-for="item in metrics"
        :key="item.label"
        :to="item.to"
        class="admin-metric"
        :class="`is-${item.tone}`"
      >
        <span><AppIcon :name="item.icon" :size="19" /></span>
        <strong>{{ item.value }}</strong>
        <small>{{ item.label }}</small>
      </RouterLink>
    </section>
    <section class="section">
      <div class="section-head">
        <div>
          <span class="eyebrow"><i></i> 待处理</span>
          <h2>优先跟进项目</h2>
        </div>
        <RouterLink to="/admin/appointments?status=pending" class="text-link">
          查看全部
        </RouterLink>
      </div>
      <div v-if="priorityAppointments.length" class="record-list section-gutter">
        <AdminAppointmentCard
          v-for="item in priorityAppointments"
          :key="item.id"
          :appointment="item"
        />
      </div>
      <div v-else class="section-gutter">
        <div class="inline-empty">当前没有待接单项目，新的机构预约会显示在这里。</div>
      </div>
    </section>
    <section class="section">
      <div class="section-head">
        <div>
          <span class="eyebrow"><i></i> 运营工具</span>
          <h2>快捷操作</h2>
        </div>
      </div>
      <div class="admin-tool-grid section-gutter">
        <RouterLink v-for="item in tools" :key="item.to" :to="item.to">
          <span :class="`is-${item.tone}`"><AppIcon :name="item.icon" :size="21" /></span>
          <strong>{{ item.label }}</strong>
          <small>{{ item.desc }}</small>
        </RouterLink>
      </div>
    </section>
    <section v-if="session.hasGlobalAdminScope" class="section">
      <div class="section-head">
        <div>
          <span class="eyebrow"><i></i> 平台权限</span>
          <h2>集团查看范围</h2>
        </div>
      </div>
      <div class="admin-super-list section-gutter">
        <RouterLink to="/admin/hospitals">
          <span><AppIcon name="hospital" :size="20" /></span>
          <div><strong>医院机构与联系电话</strong><small>维护 9 家履约医院资料</small></div>
          <AppIcon name="chevronRight" :size="17" />
        </RouterLink>
        <RouterLink to="/admin/institutions">
          <span><AppIcon name="building" :size="20" /></span>
          <div><strong>机构登录白名单</strong><small>配置手机号准入与姓名</small></div>
          <AppIcon name="chevronRight" :size="17" />
        </RouterLink>
        <RouterLink to="/admin/logs">
          <span><AppIcon name="history" :size="20" /></span>
          <div><strong>操作日志</strong><small>查看接单、方案与账号操作留痕</small></div>
          <AppIcon name="chevronRight" :size="17" />
        </RouterLink>
      </div>
    </section>
  </div>
</template>

<script setup>
import { computed } from "vue";
import { ADMIN_ROLES, DEMAND_STATUS } from "@/constants";
import { useBookingStore } from "@/stores/booking";
import { useCatalogStore } from "@/stores/catalog";
import { useSessionStore } from "@/stores/session";
import AdminAppointmentCard from "@/components/AdminAppointmentCard.vue";
import AppIcon from "@/components/AppIcon.vue";

defineOptions({ name: "AdminWorkbench" });

const session = useSessionStore();
const booking = useBookingStore();
const catalog = useCatalogStore();
const hospitalLabel = computed(
  () =>
    catalog.hospitalById(session.adminHospitalId)?.name ||
    (session.isAdminViewer
      ? "集团企康办 · 全量只读"
      : session.isSuperadmin
        ? "集团企康办 · 全量权限"
        : "未绑定医院")
);
const roleLabel = computed(
  () => ADMIN_ROLES[session.currentAdmin?.role]?.label || "院方账号"
);
const greeting = computed(() => {
  const hour = new Date().getHours();
  return hour < 11 ? "上午好" : hour < 14 ? "中午好" : hour < 18 ? "下午好" : "晚上好";
});
const todayLabel = computed(() => {
  const date = new Date();
  return `${date.getMonth() + 1}月${date.getDate()}日`;
});
const allAppointments = computed(() => booking.adminAppointments());
const metrics = computed(() => {
  const pending = allAppointments.value.filter((item) => item.status === "pending").length;
  const planning = allAppointments.value.filter((item) => item.status === "planning").length;
  const review = allAppointments.value.filter((item) => item.status === "review").length;
  const confirmed = allAppointments.value.filter((item) => item.status === "confirmed").length;
  return [
    { label: "待接单", value: pending, icon: "clock", tone: "orange", to: "/admin/appointments?status=pending" },
    { label: "方案制作中", value: planning, icon: "file", tone: "blue", to: "/admin/appointments?status=planning" },
    { label: "待机构确认", value: review, icon: "info", tone: "amber", to: "/admin/appointments?status=review" },
    { label: "已确认待执行", value: confirmed, icon: "checkCircle", tone: "green", to: "/admin/appointments?status=confirmed" }
  ];
});
const priorityAppointments = computed(() =>
  [...allAppointments.value]
    .filter((item) =>
      ["pending", "planning", "review", "revision"].includes(item.status)
    )
    .sort((a, b) => {
      const weight = { pending: 0, revision: 1, review: 2, planning: 3 };
      return (weight[a.status] ?? 9) - (weight[b.status] ?? 9);
    })
    .slice(0, 4)
);
const pendingDemands = computed(
  () => booking.adminDemands({ status: "pending" }).length
);
const tools = computed(() => {
  const items = [
    { label: "号源日历", desc: "按天配置和批量设置", icon: "calendar", tone: "blue", to: "/admin/slots" },
    { label: "专家管理", desc: "新增、编辑与显示状态", icon: "users", tone: "green", to: "/admin/experts" },
    { label: "时令主题", desc: "按月绑定课题与专家", icon: "sparkles", tone: "amber", to: "/admin/themes" },
    { label: "方案模版", desc: "一键导入标准内容", icon: "file", tone: "purple", to: "/admin/templates" },
    { label: "提需池", desc: pendingDemands.value ? `${pendingDemands.value} 条待联系` : "暂无待联系", icon: "briefcase", tone: "orange", to: "/admin/demands" },
    {
      label: session.hasGlobalAdminScope ? "医院与账号" : "本院团队",
      desc: session.hasGlobalAdminScope ? "维护医院资料并分配运营账号" : "查看本院运营账号",
      icon: session.hasGlobalAdminScope ? "hospital" : "user",
      tone: "blue",
      to: session.hasGlobalAdminScope ? "/admin/hospitals" : "/admin/accounts"
    }
  ];
  return items;
});
</script>
