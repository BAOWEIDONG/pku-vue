<template>
  <div class="screen">
    <PageHeader
      title="企业资料"
      subtitle="资料将用于院方项目组联系与方案推送"
      fallback="/me"
    />
    <div class="profile-page-hero section-gutter">
      <div>
        <span>{{ session.currentUser?.name?.slice(0, 1) }}</span>
        <div>
          <strong>{{ session.currentUser?.orgName }}</strong>
          <p>{{ session.currentUser?.name }} · {{ session.currentUser?.title || "机构联系人" }}</p>
        </div>
      </div>
      <span class="status-pill is-confirmed">
        <AppIcon name="checkCircle" :size="13" />
        资料已认证
      </span>
    </div>
    <section class="profile-complete-card section-gutter">
      <EnterpriseProfileForm
        :initial="{ ...session.currentUser }"
        submit-label="保存修改"
        :submitting="submitting"
        @submit="save"
      />
    </section>
  </div>
</template>

<script setup>
import { ref } from "vue";
import { useSessionStore } from "@/stores/session";
import { useUiStore } from "@/stores/ui";
import PageHeader from "@/components/PageHeader.vue";
import EnterpriseProfileForm from "@/components/EnterpriseProfileForm.vue";
import AppIcon from "@/components/AppIcon.vue";

const session = useSessionStore();
const ui = useUiStore();
const submitting = ref(false);

async function save(draft) {
  submitting.value = true;
  const result = await session.updateProfile(draft);
  submitting.value = false;
  if (!result.ok) ui.error(result.message);
  else ui.success("资料已更新");
}
</script>
