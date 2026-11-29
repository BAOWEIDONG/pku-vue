<template>
  <div class="auth-screen">
    <div class="auth-top">
      <button class="icon-button" type="button" aria-label="返回" @click="router.replace('/')">
        <AppIcon name="chevronLeft" :size="18" />
      </button>
      <img :src="logoUrl()" alt="北京大学国际医院" />
      <span></span>
    </div>

    <div class="auth-visual">
      <span class="auth-visual__badge">
        <AppIcon name="shield" :size="13" />
        企业健康服务
      </span>
      <h1>登录后，<br />把专家请到企业身边</h1>
      <p>手机号登录即可预约讲座、健康咨询与 1V1 报告解读，院方项目组全程跟进。</p>
    </div>

    <div v-if="revokedMessage" class="session-revoked-card">
      <AppIcon name="shield" :size="17" />
      <div>
        <strong>登录状态已失效</strong>
        <p>{{ revokedMessage }}</p>
      </div>
    </div>

    <div class="auth-card">
      <div class="auth-steps">
        <span class="is-active">1 手机号</span>
        <i></i>
        <span>2 完善资料</span>
      </div>

      <div class="field">
        <label for="login-phone">手机号 <em>*</em></label>
        <div class="input-shell">
          <span class="input-shell__prefix">+86</span>
          <input
            id="login-phone"
            v-model="phone"
            type="tel"
            inputmode="numeric"
            maxlength="11"
            placeholder="请输入手机号"
            autocomplete="tel"
            @input="error = ''"
          />
        </div>
      </div>

      <p v-if="error" class="auth-inline-error">
        <AppIcon name="alert" :size="13" />
        {{ error }}
      </p>

      <div class="field">
        <label for="login-code">验证码 <em>*</em></label>
        <div class="input-shell">
          <input
            id="login-code"
            v-model="code"
            type="tel"
            inputmode="numeric"
            maxlength="6"
            placeholder="请输入 6 位验证码"
            autocomplete="one-time-code"
            @input="error = ''"
          />
          <button
            class="input-shell__action"
            type="button"
            :disabled="countdown > 0 || phone.length !== 11"
            @click="sendCode"
          >
            {{ countdown > 0 ? `${countdown}s` : "获取验证码" }}
          </button>
        </div>
        <span v-if="demoMode" class="field-help">演示环境验证码固定为 888888。</span>
      </div>

      <label class="check-row">
        <input v-model="agree" type="checkbox" />
        <span>我已阅读并同意《企业健康服务预约须知》</span>
      </label>

      <button class="btn btn--primary btn--block auth-submit" type="button" :disabled="loading" @click="submit">
        {{ loading ? "登录中…" : "下一步" }}
        <AppIcon v-if="!loading" name="arrowRight" :size="15" />
      </button>

      <button v-if="demoMode" class="demo-login" type="button" @click="demoLogin">
        <span>
          <small>机构演示账号 · 仅限已开通手机号</small>
          <strong>13800000001 · 验证码 888888</strong>
        </span>
        <i>
          一键进入
          <AppIcon name="arrowRight" :size="13" />
        </i>
      </button>

      <p class="auth-tip">
        <AppIcon name="shield" :size="12" />
        机构手机号由集团超级管理员开通，未配置的手机号无法登录。
        <template v-if="demoMode">演示验证码固定为 888888。</template>
      </p>
    </div>
  </div>
</template>

<script setup>
import { onBeforeUnmount, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useSessionStore } from "@/stores/session";
import { useBookingStore } from "@/stores/booking";
import { isApiMode, isDemoMode } from "@/config/runtime";
import { useUiStore } from "@/stores/ui";
import { logoUrl } from "@/utils/assets";
import AppIcon from "@/components/AppIcon.vue";

const router = useRouter();
const route = useRoute();
const session = useSessionStore();
const ui = useUiStore();
const demoMode = isDemoMode();
const phone = ref("");
const code = ref("");
const agree = ref(false);
const error = ref("");
const loading = ref(false);
const countdown = ref(0);
const revokedMessage = ref("");
let timer = null;

async function sendCode() {
  error.value = "";
  if (phone.value.length !== 11) {
    error.value = "请输入 11 位手机号。";
    return;
  }
  const sent = await session.sendCode(phone.value);
  if (!sent) {
    error.value = session.lastError;
    return;
  }
  countdown.value = 60;
  ui.success(
    demoMode ? "验证码已发送，演示验证码为 888888" : "验证码已发送，请注意查收"
  );
  timer = window.setInterval(() => {
    countdown.value -= 1;
    if (countdown.value <= 0) {
      window.clearInterval(timer);
      timer = null;
    }
  }, 1000);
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
    error.value = "请先阅读并同意预约须知。";
    return;
  }
  loading.value = true;
  const result = await session.loginClient(phone.value, code.value);
  loading.value = false;
  if (!result.ok) {
    error.value = typeof result === "string" ? result : result.message;
    return;
  }
  if (isApiMode()) await useBookingStore().hydrateApi();
  const redirect = String(route.query.redirect || "/");
  if (!result.profileCompleted) {
    router.replace({ path: "/profile/complete", query: { redirect } });
  } else {
    router.replace(redirect);
  }
}

async function demoLogin() {
  phone.value = "13800000001";
  code.value = "888888";
  agree.value = true;
  await submit();
}

onBeforeUnmount(() => {
  if (timer) window.clearInterval(timer);
});
</script>
