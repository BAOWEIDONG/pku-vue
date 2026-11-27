<template>
  <div class="auth-screen vue-auth-screen">
    <header class="vue-auth-top">
      <button type="button" class="detail-back" aria-label="返回" @click="router.replace('/')">
        <AppIcon name="chevronLeft" :size="24" />
      </button>
      <img :src="logoUrl()" alt="北京大学国际医院" />
      <RouterLink to="/admin/login" class="auth-admin-link">院方入口</RouterLink>
    </header>
    <section class="vue-auth-visual">
      <span class="auth-visual__badge">
        <AppIcon name="shield" :size="13" />
        保险与企业专属健康服务
      </span>
      <h1>把医学专家<br />请到企业身边</h1>
      <p>
        名医入企是北京大学国际医院面向保险公司与企业提供的专家到企健康服务。
        使用已开通的机构手机号登录后，即可查看号源并发起预约。
      </p>
      <div class="vue-auth-stats">
        <div><strong>{{ stats.experts }}</strong><span>在库专家</span></div>
        <div><strong>{{ stats.hospitals }}</strong><span>履约医院</span></div>
        <div><strong>{{ stats.services }}</strong><span>到企服务</span></div>
      </div>
    </section>
    <section class="vue-auth-card">
      <div class="vue-auth-card__head">
        <span>机构人员登录</span>
        <h2>手机号验证</h2>
        <p>无需注册。机构手机号由北大医疗项目组提前开通。</p>
      </div>
      <form @submit.prevent="submit">
        <label class="auth-field">
          <span>手机号</span>
          <div>
            <b>+86</b>
            <input
              v-model="phone"
              type="tel"
              inputmode="numeric"
              maxlength="11"
              placeholder="请输入机构登录手机号"
              autocomplete="tel"
              @input="error = ''"
            />
          </div>
        </label>
        <label class="auth-field">
          <span>验证码</span>
          <div>
            <input
              v-model="code"
              type="text"
              inputmode="numeric"
              maxlength="6"
              placeholder="请输入 6 位验证码"
              autocomplete="one-time-code"
              @input="error = ''"
            />
            <button
              type="button"
              class="auth-code-button"
              :disabled="countdown > 0 || phone.length !== 11"
              @click="sendCode"
            >
              {{ countdown > 0 ? `${countdown}s 后重发` : "获取验证码" }}
            </button>
          </div>
        </label>
        <p v-if="error" class="auth-error">
          <AppIcon name="alert" :size="15" />
          {{ error }}
        </p>
        <label class="check-row">
          <input v-model="agree" type="checkbox" />
          <span>
            我已阅读并同意《服务说明》与《隐私保护说明》，同意平台为预约服务使用以上信息。
          </span>
        </label>
        <button
          type="submit"
          class="btn btn--primary btn--block auth-submit"
          :disabled="loading"
        >
          {{ loading ? "登录中…" : "登录并继续" }}
          <AppIcon v-if="!loading" name="arrowRight" :size="17" />
        </button>
      </form>
      <div class="auth-demo-tip">
        <strong>演示账号</strong>
        <span>机构手机号：13800000001</span>
        <span>验证码：888888</span>
        <button type="button" @click="fillDemo">一键填入</button>
      </div>
    </section>
    <p class="auth-footnote">
      本服务在微信内置浏览器与手机浏览器中均可使用，不依赖微信公众号授权。
    </p>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { SERVICE_IDS } from "@/constants";
import { useCatalogStore } from "@/stores/catalog";
import { useSessionStore } from "@/stores/session";
import { useUiStore } from "@/stores/ui";
import { logoUrl } from "@/utils/assets";
import AppIcon from "@/components/AppIcon.vue";

const router = useRouter();
const route = useRoute();
const session = useSessionStore();
const catalog = useCatalogStore();
const ui = useUiStore();
const phone = ref("");
const code = ref("");
const agree = ref(false);
const error = ref("");
const loading = ref(false);
const countdown = ref(0);
const stats = computed(() => ({
  experts: catalog.publishedExperts.length,
  hospitals: catalog.activeHospitals.length,
  services: SERVICE_IDS.length
}));
let timer = null;

function sendCode() {
  error.value = "";
  if (phone.value.length !== 11) {
    error.value = "请输入 11 位手机号。";
    return;
  }
  if (!session.sendCode(phone.value)) {
    error.value = session.lastError;
    return;
  }
  countdown.value = 60;
  ui.success("验证码已发送，演示验证码为 888888");
  timer = window.setInterval(() => {
    countdown.value -= 1;
    if (countdown.value <= 0) {
      window.clearInterval(timer);
      timer = null;
    }
  }, 1000);
}

function fillDemo() {
  phone.value = "13800000001";
  code.value = "888888";
  error.value = "";
}

async function submit() {
  error.value = "";
  if (phone.value.length !== 11) {
    error.value = "请输入正确的手机号。";
    return;
  }
  if (!code.value) {
    error.value = "请输入验证码。";
    return;
  }
  if (!agree.value) {
    error.value = "请先阅读并同意服务说明。";
    return;
  }
  loading.value = true;
  const result = session.loginClient(phone.value, code.value);
  loading.value = false;
  if (!result.ok) {
    error.value = result.message;
    return;
  }
  const redirect = String(route.query.redirect || "/");
  if (!result.profileCompleted) {
    router.replace({
      path: "/profile/complete",
      query: { redirect }
    });
  } else {
    router.replace(redirect);
  }
}

onBeforeUnmount(() => {
  if (timer) window.clearInterval(timer);
});
</script>
