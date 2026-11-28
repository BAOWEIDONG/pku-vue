<template>
  <div class="admin-login-screen">
    <header class="vue-auth-top">
      <button type="button" class="detail-back" @click="router.replace('/')">
        <AppIcon name="chevronLeft" :size="24" />
      </button>
      <img :src="logoUrl()" alt="北京大学国际医院" />
      <span></span>
    </header>
    <section class="admin-login-hero">
      <span class="admin-login-hero__icon"><AppIcon name="shield" :size="24" /></span>
      <p>北京大学国际医院 · 名医入企</p>
      <h1>院方工作台</h1>
      <span>仅限已分配的超级管理员与医院运营账号登录</span>
    </section>
    <section class="admin-login-card">
      <div class="admin-login-card__head">
        <span>院方项目人员登录</span>
        <h2>账号密码</h2>
        <p>机构人员请返回首页使用手机号登录。</p>
      </div>
      <form @submit.prevent="submit">
        <label class="auth-field">
          <span>登录账号</span>
          <div>
            <AppIcon name="user" :size="18" />
            <input
              v-model.trim="username"
              autocomplete="username"
              placeholder="请输入院方账号"
            />
          </div>
        </label>
        <label class="auth-field">
          <span>密码</span>
          <div>
            <AppIcon name="lock" :size="18" />
            <input
              v-model="password"
              type="password"
              autocomplete="current-password"
              placeholder="请输入密码"
            />
          </div>
        </label>
        <p v-if="error" class="auth-error"><AppIcon name="alert" :size="15" />{{ error }}</p>
        <button type="submit" class="btn btn--primary btn--block auth-submit" :disabled="loading">
          {{ loading ? "登录中…" : "进入院方工作台" }}
          <AppIcon v-if="!loading" name="arrowRight" :size="17" />
        </button>
      </form>
      <div class="admin-demo-accounts">
        <strong>演示账号</strong>
        <button type="button" @click="fill('admin', 'pkuih2026')">
          <span>超级管理员</span>
          <em>admin / pkuih2026</em>
        </button>
        <button type="button" @click="fill('pkuih', 'pkuih2026')">
          <span>国际医院运营</span>
          <em>pkuih / pkuih2026</em>
        </button>
      </div>
    </section>
    <p class="admin-login-footnote">
      未分配账号无法登录。超级管理员可在“账号管理”中分配医院运营账号。
    </p>
  </div>
</template>

<script setup>
import { ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useSessionStore } from "@/stores/session";
import { useCatalogStore } from "@/stores/catalog";
import { useBookingStore } from "@/stores/booking";
import { isApiMode } from "@/config/runtime";
import { logoUrl } from "@/utils/assets";
import AppIcon from "@/components/AppIcon.vue";

const router = useRouter();
const route = useRoute();
const session = useSessionStore();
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
