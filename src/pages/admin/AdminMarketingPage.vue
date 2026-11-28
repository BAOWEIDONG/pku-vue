<template>
  <div class="screen admin-marketing-page">
    <PageHeader
      title="展业海报"
      eyebrow="平台公共 / 本院专属"
      subtitle="院方自行上传宣传海报，客户端与项目人员可下载分享"
      :back="false"
    >
      <template #actions>
        <button type="button" class="icon-button" @click="openNew"><AppIcon name="plus" :size="20" /></button>
      </template>
    </PageHeader>
    <section class="marketing-admin-tip section-gutter">
      <AppIcon name="info" :size="19" />
      <p>
        <template v-if="session.isSuperadmin">
          超级管理员只维护平台公共海报，不管理各医院上传内容。
        </template>
        <template v-else>
          您上传的海报仅归属 {{ hospitalName }}，由本院运营维护。
        </template>
        海报二维码在客户端动态生成，无需固定在图片里。
      </p>
    </section>
    <div class="poster-grid section-gutter">
      <article v-for="item in posters" :key="item.id" class="poster-card">
        <div class="poster-card__image">
          <img :src="resolveImage(item.image)" alt="" loading="lazy" />
          <em>{{ item.ownerType === "system" ? "平台公共" : "本院专属" }}</em>
        </div>
        <div class="poster-card__copy">
          <strong>{{ item.title }}</strong>
          <div class="poster-admin-actions">
            <button type="button" @click="edit(item)"><AppIcon name="edit" :size="14" />编辑</button>
            <button type="button" @click="toggle(item)">
              <AppIcon :name="item.active === false ? 'checkCircle' : 'x'" :size="14" />
              {{ item.active === false ? "显示" : "隐藏" }}
            </button>
            <button type="button" class="is-danger" @click="remove(item)"><AppIcon name="trash" :size="14" /></button>
          </div>
        </div>
      </article>
    </div>
    <EmptyState
      v-if="!posters.length"
      title="暂无海报"
      description="上传医院或平台的宣传海报，用于项目人员下载分享。"
      icon="image"
    />
    <BottomSheet v-model="editorOpen" :title="draft.id ? '编辑海报' : '上传海报'" eyebrow="图片会压缩后本地保存">
      <label class="form-field">
        <span>海报名称 <em>*</em></span>
        <input v-model.trim="draft.title" placeholder="如：名医入企 · 健康讲座" />
      </label>
      <label class="poster-upload-zone">
        <input type="file" accept="image/*" @change="upload" />
        <img v-if="draft.image" :src="resolveImage(draft.image)" alt="" />
        <span v-else><AppIcon name="image" :size="28" /><strong>上传海报图片</strong><small>建议竖版 3:4，系统会压缩优化</small></span>
      </label>
      <div class="switch-row">
        <span><strong>启用显示</strong><small>关闭后客户端不展示</small></span>
        <input v-model="draft.active" type="checkbox" />
      </div>
      <template #footer>
        <button type="button" class="btn btn--ghost" @click="editorOpen = false">取消</button>
        <button type="button" class="btn btn--primary" @click="save">保存海报</button>
      </template>
    </BottomSheet>
  </div>
</template>

<script setup>
import { computed, reactive, ref } from "vue";
import { useBookingStore } from "@/stores/booking";
import { useCatalogStore } from "@/stores/catalog";
import { useSessionStore } from "@/stores/session";
import { useUiStore } from "@/stores/ui";
import { assetUrl } from "@/utils/assets";
import { compressImage } from "@/utils/image";
import AppIcon from "@/components/AppIcon.vue";
import PageHeader from "@/components/PageHeader.vue";
import BottomSheet from "@/components/BottomSheet.vue";
import EmptyState from "@/components/EmptyState.vue";

const booking = useBookingStore();
const catalog = useCatalogStore();
const session = useSessionStore();
const ui = useUiStore();
const editorOpen = ref(false);
const draft = reactive({
  id: "",
  title: "",
  image: "",
  active: true,
  ownerType: "hospital",
  hospitalId: ""
});
const hospitalName = computed(
  () => catalog.hospitalById(session.adminHospitalId)?.name || "本院"
);
const posters = computed(() =>
  booking.posters.filter((item) =>
    session.isSuperadmin
      ? item.ownerType === "system"
      : item.ownerType !== "system" &&
        item.hospitalId === session.adminHospitalId
  )
);

function resolveImage(value) {
  return /^data:/.test(value || "") ? value : assetUrl(value);
}

function openNew() {
  Object.assign(draft, {
    id: "",
    title: "",
    image: "",
    active: true,
    ownerType: session.isSuperadmin ? "system" : "hospital",
    hospitalId: session.isSuperadmin ? "" : session.adminHospitalId
  });
  editorOpen.value = true;
}

function edit(item) {
  Object.assign(draft, item);
  editorOpen.value = true;
}

async function upload(event) {
  const file = event.target.files?.[0];
  event.target.value = "";
  if (!file) return;
  try {
    draft.image = await compressImage(file, {
      maxWidth: 1200,
      maxHeight: 1800,
      quality: 0.82
    });
    ui.success("海报已载入");
  } catch (error) {
    ui.error(error.message);
  }
}

async function save() {
  if (!draft.title.trim()) return ui.error("请填写海报名称。");
  if (!draft.image) return ui.error("请上传海报图片。");
  const result = await booking.savePoster({
    ...draft,
    ownerType: session.isSuperadmin ? "system" : "hospital",
    hospitalId: session.isSuperadmin ? "" : session.adminHospitalId
  });
  if (result && result.ok === false) {
    ui.error(result.message || "海报保存失败，请稍后重试。");
    return;
  }
  editorOpen.value = false;
  ui.success("海报已保存");
}

async function toggle(item) {
  const result = await booking.savePoster({
    ...item,
    active: item.active === false
  });
  if (result && result.ok === false) {
    ui.error(result.message || "操作失败，请稍后重试。");
    return;
  }
  ui.success(item.active === false ? "海报已显示" : "海报已隐藏");
}

async function remove(item) {
  const ok = await ui.confirm({
    title: "删除海报",
    message: `确认删除「${item.title}」？`,
    confirmText: "删除",
    danger: true
  });
  if (!ok) return;
  const removed = await booking.removePoster(item.id);
  if (removed && removed.ok === false) {
    ui.error(removed.message || "删除失败，请稍后重试。");
    return;
  }
  ui.success("海报已删除");
}
</script>
