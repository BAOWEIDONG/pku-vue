<template>
  <div class="app-frame">
    <header v-if="!route.meta.hideTopbar" class="topbar">
      <RouterLink to="/" class="topbar__brand" aria-label="返回首页">
        <img :src="logoUrl()" alt="北京大学国际医院" />
        <span>
          <strong>名医入企</strong>
          <small>白大褂到企 · 企业健康服务</small>
        </span>
      </RouterLink>
      <div class="topbar__actions">
        <RouterLink
          v-if="!session.isClientLoggedIn"
          to="/login"
          class="topbar__login"
        >
          机构登录
          <AppIcon name="arrowRight" :size="14" />
        </RouterLink>
        <RouterLink v-else to="/me" class="avatar-button" :aria-label="session.currentUser?.name">
          {{ initials }}
        </RouterLink>
      </div>
    </header>
    <main
      class="app-content"
      :class="{
        'has-tabbar': !route.meta.hideTabbar,
        'is-fullscreen-route': route.meta.hideTopbar
      }"
    >
      <RouterView v-slot="{ Component, route: currentRoute }">
        <KeepAlive
          :include="[
            'HomePage',
            'ExpertsPage',
            'AppointmentsPage',
            'DemandsPage',
            'ThemesPage',
            'MePage'
          ]"
        >
          <component :is="Component" :key="currentRoute.name || currentRoute.path" />
        </KeepAlive>
      </RouterView>
    </main>
    <ClientTabbar v-if="!route.meta.hideTabbar" />
  </div>
</template>

<script setup>
import { computed } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useSessionStore } from "@/stores/session";
import { useEdgeSwipeBack } from "@/composables/useEdgeSwipeBack";
import { logoUrl } from "@/utils/assets";
import AppIcon from "@/components/AppIcon.vue";
import ClientTabbar from "@/components/ClientTabbar.vue";

const route = useRoute();
const router = useRouter();
const session = useSessionStore();
useEdgeSwipeBack(router, "/");
const initials = computed(() => {
  const name = session.currentUser?.name || session.currentUser?.orgName || "企";
  return String(name).slice(0, 1);
});
</script>
