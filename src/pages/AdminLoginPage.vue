<template>
  <div class="admin-login">
    <div class="admin-login__top">
      <button
        class="icon-button"
        type="button"
        aria-label="返回客户端"
        @click="router.replace('/')"
      >
        <AppIcon name="chevronLeft" :size="18" />
      </button>
      <img :src="logoUrl()" alt="北京大学国际医院" />
      <span></span>
    </div>
    <div class="admin-login__hero">
      <span><AppIcon name="shield" :size="14" /> 院方工作台</span>
      <h1>医院运营与<br />项目管理登录</h1>
      <p>超级管理员可分配医院运营与只读查看账号；医院运营维护本院数据，集团数据查看员仅查看全部数据。</p>
    </div>
    <form class="admin-login__card" @submit.prevent="submit">
      <div class="field">
        <label for="admin-username">账号</label>
        <input
          id="admin-username"
          v-model.trim="username"
          type="text"
          placeholder="请输入院方账号"
          autocomplete="username"
        />
      </div>
      <div class="field">
        <label for="admin-password">密码</label>
        <input
          id="admin-password"
          v-model="password"
          type="password"
          placeholder="请输入密码"
          autocomplete="current-password"
        />
      </div>
      <p v-if="error" class="admin-login__error">
        <AppIcon name="alert" :size="13" /> {{ error }}
      </p>
      <button class="btn btn--primary btn--block" type="submit" :disabled="loading">
        {{ loading ? "登录中…" : "登录工作台" }}
        <AppIcon v-if="!loading" name="arrowRight" :size="15" />
      </button>
      <div v-if="demoMode" class="admin-login__demo">
        <strong>演示账号</strong>
        <span role="button" tabindex="0" @click="fill('admin', 'pkuih2026')">
          超级管理员 admin / pkuih2026
        </span>
        <span role="button" tabindex="0" @click="fill('pkuih', 'pkuih2026')">
          医院运营 pkuih / pkuih2026
        </span>
        <span role="button" tabindex="0" @click="fill('observer', 'pkuih2026')">
          集团数据查看员 observer / pkuih2026
        </span>
        <span role="button" tabindex="0" @click="fill('shenzhen', 'pkuih2026')">
          其他医院：医院 ID / pkuih2026（如 shenzhen、zibo、luan、kaide）
        </span>
      </div>
    </form>
  </div>
</template>

<script setup>
import { ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useSessionStore } from "@/stores/session";
import { useCatalogStore } from "@/stores/catalog";
import { useBookingStore } from "@/stores/booking";
import { isApiMode, isDemoMode } from "@/config/runtime";
import { logoUrl } from "@/utils/assets";
import AppIcon from "@/components/AppIcon.vue";

const router = useRouter();
const route = useRoute();
const session = useSessionStore();
const demoMode = isDemoMode();
const username = ref("");
const password = ref("");
const error = ref("");
const loading = ref(false);

function fill(user, pass) {
  username.value = user;
  password.value = pass;
  error.value = "";
}

async function submit() {
  error.value = "";
  if (!username.value || !password.value) {
    error.value = "请输入账号和密码。";
    return;
  }
  loading.value = true;
  const result = await session.loginAdmin(username.value, password.value);
  loading.value = false;
  if (!result.ok) {
    error.value = result.message;
    return;
  }
  if (isApiMode()) {
    await useBookingStore().hydrateApi();
    await useCatalogStore().hydrateApi();
  }
  router.replace(String(route.query.redirect || "/admin"));
}
</script>

<style scoped>
.admin-login__demo span[role="button"] {
  cursor: pointer;
}
</style>
