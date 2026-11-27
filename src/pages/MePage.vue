<template>
  <div class="screen me-screen">
    <PageHeader title="我的" eyebrow="企业健康服务账户" :back="false" />
    <section v-if="!session.isClientLoggedIn" class="section-gutter">
      <div class="login-required vue-login-required">
        <div class="login-required__icon"><AppIcon name="user" :size="28" /></div>
        <h2>登录后管理预约</h2>
        <p>查看活动方案、项目对接人、提需进度与企业资料。</p>
        <RouterLink to="/login" class="btn btn--primary btn--block">手机号登录</RouterLink>
      </div>
    </section>
    <template v-else>
      <section class="me-profile-card section-gutter">
        <div class="me-profile-card__avatar">{{ initials }}</div>
        <div class="me-profile-card__copy">
          <span>{{ session.currentUser.orgType }}</span>
          <h1>{{ session.currentUser.name }}</h1>
          <strong>{{ session.currentUser.orgName }}</strong>
          <p>{{ session.currentUser.title || "机构联系人" }}</p>
        </div>
        <RouterLink to="/profile" class="icon-button"><AppIcon name="edit" :size="17" /></RouterLink>
        <div class="me-profile-card__phone">
          <span>登录手机号</span>
          <strong>{{ formatPhone(session.currentUser.phone) }}</strong>
          <button type="button" @click="copyPhone(session.currentUser.phone)">
            <AppIcon name="copy" :size="14" /> 复制
          </button>
        </div>
        <div class="me-profile-card__email">
          <AppIcon name="mail" :size="15" />
          <span>{{ session.currentUser.email }}</span>
        </div>
      </section>

      <section class="me-stat-row section-gutter">
        <RouterLink to="/appointments">
          <strong>{{ activeCount }}</strong>
          <span>进行中预约</span>
        </RouterLink>
        <RouterLink to="/appointments">
          <strong>{{ pendingConfirmCount }}</strong>
          <span>待确认方案</span>
        </RouterLink>
        <RouterLink to="/demands">
          <strong>{{ activeDemandCount }}</strong>
          <span>进行中提需</span>
        </RouterLink>
      </section>

      <section class="me-menu-card section-gutter">
        <RouterLink to="/appointments" class="me-menu-item">
          <span class="is-blue"><AppIcon name="calendar" :size="20" /></span>
          <div><strong>我的预约</strong><small>活动方案与项目进度</small></div>
          <AppIcon name="chevronRight" :size="17" />
        </RouterLink>
        <RouterLink to="/demands" class="me-menu-item">
          <span class="is-orange"><AppIcon name="briefcase" :size="20" /></span>
          <div><strong>我的提需</strong><small>资源协调与匹配结果</small></div>
          <AppIcon name="chevronRight" :size="17" />
        </RouterLink>
        <RouterLink to="/profile" class="me-menu-item">
          <span class="is-green"><AppIcon name="building" :size="20" /></span>
          <div><strong>企业资料</strong><small>联系人与通知邮箱</small></div>
          <AppIcon name="chevronRight" :size="17" />
        </RouterLink>
        <button type="button" class="me-menu-item" @click="openNotifications">
          <span class="is-purple"><AppIcon name="mail" :size="20" /></span>
          <div>
            <strong>通知消息</strong>
            <small>{{ unread ? `${unread} 条未读提醒` : "暂无未读提醒" }}</small>
          </div>
          <i v-if="unread" class="me-menu-badge">{{ unread }}</i>
          <AppIcon name="chevronRight" :size="17" />
        </button>
        <RouterLink to="/marketing" class="me-menu-item">
          <span class="is-amber"><AppIcon name="image" :size="20" /></span>
          <div><strong>展业物料</strong><small>下载分享宣传海报</small></div>
          <AppIcon name="chevronRight" :size="17" />
        </RouterLink>
      </section>

      <section class="hospital-contact-card section-gutter">
        <div class="hospital-contact-card__head">
          <span><AppIcon name="hospital" :size="20" /></span>
          <div>
            <small>当前履约医院</small>
            <strong>{{ catalog.currentHospital?.name }}</strong>
          </div>
          <button type="button" class="text-link" @click="hospitalOpen = true">切换</button>
        </div>
        <div class="hospital-contact-card__body">
          <p>{{ catalog.currentHospital?.address }}</p>
          <a :href="`tel:${catalog.currentHospital?.contactPhone}`">
            <AppIcon name="phone" :size="16" />
            {{ catalog.currentHospital?.contactPhone }}
          </a>
        </div>
      </section>

      <section class="me-help section-gutter">
        <details>
          <summary>预约与取消规则</summary>
          <p>大咖医生需提前 30 天申请及取消；主任专家、专业医生需提前 14/7 天申请，取消需至少提前 7 天。</p>
        </details>
        <details>
          <summary>关于推送通知</summary>
          <p>平台不直接调用短信或邮件网关。医院运营会复制个性化文案并自行发送，复制动作会被记录为已推送。</p>
        </details>
      </section>

      <button type="button" class="me-logout section-gutter" @click="logout">
        <AppIcon name="logout" :size="18" />
        退出登录
      </button>
    </template>

    <BottomSheet v-model="notificationOpen" title="通知消息" eyebrow="方案与项目进度">
      <div v-if="notifications.length" class="notification-list">
        <RouterLink
          v-for="item in notifications"
          :key="item.id"
          :to="item.appointmentId ? `/appointments/${item.appointmentId}` : '/appointments'"
          class="notification-item"
          @click="notificationOpen = false"
        >
          <i :class="{ 'is-unread': !item.read }"></i>
          <div><p>{{ item.text }}</p><small>{{ formatDateTime(item.at) }}</small></div>
        </RouterLink>
      </div>
      <div v-else class="inline-empty">暂无通知消息。</div>
    </BottomSheet>
    <HospitalSwitcher v-model="hospitalOpen" />
  </div>
</template>

<script setup>
import { computed, ref } from "vue";
import { useRouter } from "vue-router";
import { useBookingStore } from "@/stores/booking";
import { useCatalogStore } from "@/stores/catalog";
import { useSessionStore } from "@/stores/session";
import { useUiStore } from "@/stores/ui";
import { copyText } from "@/utils/clipboard";
import { formatDateTime } from "@/utils/date";
import AppIcon from "@/components/AppIcon.vue";
import PageHeader from "@/components/PageHeader.vue";
import BottomSheet from "@/components/BottomSheet.vue";
import HospitalSwitcher from "@/components/HospitalSwitcher.vue";

const router = useRouter();
const session = useSessionStore();
const booking = useBookingStore();
const catalog = useCatalogStore();
const ui = useUiStore();
const notificationOpen = ref(false);
const hospitalOpen = ref(false);
const initials = computed(() => {
  const name = session.currentUser?.name || "企业";
  return name.slice(-2);
});
const activeCount = computed(
  () =>
    booking.clientAppointments.filter(
      (item) => !["completed", "cancelled"].includes(item.status)
    ).length
);
const pendingConfirmCount = computed(
  () =>
    booking.clientAppointments.filter((item) => item.status === "review").length
);
const activeDemandCount = computed(
  () =>
    booking.clientDemands.filter(
      (item) => !["closed", "cancelled", "converted"].includes(item.status)
    ).length
);
const notifications = computed(() =>
  booking.notifications.filter(
    (item) => item.userId === session.currentUser?.phone
  )
);
const unread = computed(() => booking.unreadForClient());

function formatPhone(value) {
  const text = String(value || "");
  return text ? `${text.slice(0, 3)} ${text.slice(3, 7)} ${text.slice(7)}` : "";
}

async function copyPhone(value) {
  if (await copyText(value)) {
    ui.success("手机号已复制");
  } else {
    ui.error("复制失败");
  }
}

async function logout() {
  const confirmed = await ui.confirm({
    title: "退出登录",
    message: "下次使用该手机号登录后，仍会保留您的预约与提需记录。",
    confirmText: "退出",
    danger: true
  });
  if (!confirmed) return;
  session.logoutClient();
  router.replace("/");
}

function openNotifications() {
  notificationOpen.value = true;
  booking.markNotificationsRead();
}
</script>
