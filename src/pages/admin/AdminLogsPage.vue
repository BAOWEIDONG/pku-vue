<template>
  <div class="screen admin-logs-page">
    <PageHeader
      title="操作日志"
      eyebrow="超级管理员可见"
      subtitle="记录接单、方案、推送复制、号源、专家与账号操作"
      fallback="/admin"
    />
    <div class="admin-log-filters section-gutter">
      <label class="search-box">
        <AppIcon name="search" :size="16" />
        <input v-model.trim="search" placeholder="搜索操作人 / 内容" />
      </label>
      <span>最近 {{ logs.length }} 条</span>
    </div>
    <div class="log-list section-gutter">
      <article v-for="item in logs" :key="item.id" class="log-card">
        <span class="log-card__icon"><AppIcon :name="iconOf(item.action)" :size="18" /></span>
        <div>
          <div class="log-card__head">
            <strong>{{ item.action }}</strong>
            <small>{{ formatDateTime(item.at) }}</small>
          </div>
          <p>{{ item.detail }}</p>
          <em>
            {{ item.actor?.name || "系统" }}
            <template v-if="item.actor?.role">· {{ roleLabel(item.actor.role) }}</template>
            <template v-if="item.entityType">· {{ item.entityType }}</template>
          </em>
        </div>
      </article>
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from "vue";
import { useBookingStore } from "@/stores/booking";
import { formatDateTime } from "@/utils/date";
import AppIcon from "@/components/AppIcon.vue";
import PageHeader from "@/components/PageHeader.vue";

const booking = useBookingStore();
const search = ref("");
const logs = computed(() => {
  const q = search.value.toLowerCase();
  return booking.operationLogs
    .filter(
      (item) =>
        !q ||
        `${item.action} ${item.detail} ${item.actor?.name || ""}`
          .toLowerCase()
          .includes(q)
    )
    .slice(0, 300);
});

function iconOf(action) {
  if (action.includes("接单")) return "briefcase";
  if (action.includes("推送") || action.includes("邮件")) return "send";
  if (action.includes("号源")) return "calendar";
  if (action.includes("账号")) return "user";
  if (action.includes("专家")) return "users";
  if (action.includes("医院")) return "hospital";
  return "history";
}

function roleLabel(role) {
  return role === "superadmin"
    ? "超级管理员"
    : role === "operator"
      ? "医院运营"
      : role === "client"
        ? "机构人员"
        : role;
}
</script>
