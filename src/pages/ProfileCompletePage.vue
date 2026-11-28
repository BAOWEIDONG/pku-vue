<template>
  <div class="auth-screen profile-complete-screen">
    <header class="vue-auth-top">
      <span></span>
      <img :src="logoUrl()" alt="北京大学国际医院" />
      <button type="button" class="auth-logout" @click="logout">退出</button>
    </header>
    <section class="profile-complete-head">
      <span class="profile-complete-head__step">登录成功 · 最后一步</span>
      <h1>完善企业资料</h1>
      <p>
        预约方案、项目进度和推送通知将发送至以下联系人。通知邮箱为必填项，
        所在省市已根据定位/首页城市自动同步。
      </p>
    </section>
    <section class="profile-complete-card">
      <EnterpriseProfileForm
        :initial="initial"
        submit-label="完成并进入平台"
        :submitting="submitting"
        @submit="save"
      />
    </section>
  </div>
</template>

<script setup>
import { computed, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useSessionStore } from "@/stores/session";
import { useUiStore } from "@/stores/ui";
import { logoUrl } from "@/utils/assets";
import EnterpriseProfileForm from "@/components/EnterpriseProfileForm.vue";

const session = useSessionStore();
const ui = useUiStore();
const router = useRouter();
const route = useRoute();
const submitting = ref(false);
const initial = computed(() => ({ ...session.currentUser }));

async function save(draft) {
  submitting.value = true;
  const result = await session.updateProfile(draft);
  submitting.value = false;
  if (!result.ok) {
    ui.error(result.message);
    return;
  }
  ui.success("资料已保存");
  router.replace(String(route.query.redirect || "/"));
}

function logout() {
  session.logoutClient();
  router.replace("/login");
}
</script>
