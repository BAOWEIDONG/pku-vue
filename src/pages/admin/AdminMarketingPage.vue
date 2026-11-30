<template>
  <div class="admin-marketing-page">
    <div class="marketing-tools" :class="{ 'marketing-tools--single': session.isSuperadmin }">
      <div v-if="!session.isSuperadmin" class="marketing-filter">
        <button
          v-for="item in filters"
          :key="item.id"
          :class="{ 'is-active': filter === item.id }"
          type="button"
          @click="filter = item.id"
        >
          {{ item.label }}
        </button>
      </div>
      <span v-else class="marketing-scope-label">官方海报</span>
      <button v-if="session.canEditAdmin" class="btn btn--primary btn--sm" type="button" @click="openNew">
        <AppIcon name="plus" :size="13" />
        {{ session.isSuperadmin ? "上传官方海报" : "上传本院海报" }}
      </button>
    </div>

    <section class="marketing-hero">
      <span class="marketing-hero__badge">
        <AppIcon name="send" :size="13" />
        统一展业海报库
      </span>
      <h2>把专业服务，变成可分享的邀请</h2>
      <p>
        {{ session.isAdminViewer
          ? "可查看平台官方海报与各医院物料，选择高清图下载或分享；只读账号不能上传、编辑或删除。"
          : session.isSuperadmin
          ? "平台官方海报由超级管理员维护；医院运营可保存、下载并分享，也可自行上传本院物料。"
          : "官方海报可直接保存分享；本院自有海报由你上传维护，保存后即可分享或下载。" }}
        海报仅保留预约二维码，不展示项目人员姓名与电话。
      </p>
      <div class="marketing-hero__facts">
        <span><b>{{ officialCount }}</b>张官方</span>
        <span v-if="!session.isSuperadmin"><b>{{ hospitalCount }}</b>张本院自有</span>
      </div>
    </section>

    <div v-if="posters.length" class="poster-list">
      <button
        v-for="item in posters"
        :key="item.id"
        class="poster-card"
        type="button"
        @click="preview = item"
      >
        <span class="poster-card__visual">
          <img :src="resolveImage(item.image)" :alt="item.title" loading="lazy" decoding="async" />
          <i>{{ posterEyebrow(item) }}</i>
          <em class="poster-card__scope" :class="item.ownerType === 'system' ? 'is-official' : 'is-hospital'">
            {{ item.ownerType === "system" ? "官方海报" : "本院海报" }}
          </em>
        </span>
        <span class="poster-card__copy">
          <strong>{{ item.title }}</strong>
          <span>{{ posterDesc(item) }}</span>
          <span class="poster-card__tags">
            <i v-for="tag in posterTags(item)" :key="tag">{{ tag }}</i>
          </span>
          <b>查看 · 下载 · 分享 <AppIcon name="arrowRight" :size="12" /></b>
        </span>
      </button>
    </div>

    <div v-else class="empty-state marketing-empty">
      <span class="empty-state__icon"><AppIcon name="send" :size="26" /></span>
      <h3>{{ filter === "hospital" ? "暂无本院海报" : "暂无海报" }}</h3>
      <p>{{ session.isAdminViewer ? "当前筛选下没有可查看的海报。" : session.isSuperadmin ? "上传官方海报后，各医院运营即可下载分享。" : "可上传本院自有海报，保存后直接分享给客户。" }}</p>
      <button v-if="session.canEditAdmin" class="btn btn--primary btn--sm" type="button" @click="openNew">
        <AppIcon name="plus" :size="13" />
        {{ session.isSuperadmin ? "上传官方海报" : "上传本院海报" }}
      </button>
    </div>

    <div class="marketing-guide">
      <div><span>01</span><strong>平台维护官方海报</strong><p>超级管理员维护品牌主视觉与标准海报。</p></div>
      <div><span>02</span><strong>医院维护本院物料</strong><p>各医院运营自行上传、编辑和删除本院海报，平台不代为管理。</p></div>
      <div><span>03</span><strong>下载或分享给客户</strong><p>保存高清图发朋友圈，或复制预约链接。</p></div>
    </div>

    <BottomSheet v-model="editorOpen" :title="draft.id ? '编辑海报' : '上传海报'" eyebrow="自动压缩至 2MB 以内后保存">
      <label class="form-field">
        <span>海报名称 <em>*</em></span>
        <input v-model.trim="draft.title" placeholder="如：名医入企 · 健康讲座" />
      </label>
      <label class="poster-upload-zone">
        <input type="file" accept="image/*" @change="upload" />
        <img v-if="draft.image" :src="resolveImage(draft.image)" alt="" />
        <span v-else>
          <AppIcon name="image" :size="28" />
          <strong>上传海报图片</strong>
          <small>支持 JPG / PNG，建议竖版 3:4，压缩后不超过 2MB</small>
        </span>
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

    <BottomSheet v-model="previewOpen" :title="previewItem?.title || '海报预览'" eyebrow="海报详情">
      <img v-if="previewItem" :src="resolveImage(previewItem.image)" :alt="previewItem.title" class="poster-preview-image" />
      <p class="detail-note">微信中可直接长按图片保存到相册，再发送朋友圈或客户群。二维码统一指向企业健康服务平台。</p>
      <template #footer>
        <button v-if="previewItem && manageable(previewItem)" type="button" class="btn btn--ghost" @click="editFromPreview">
          编辑
        </button>
        <button type="button" class="btn btn--primary" @click="preview = null">完成</button>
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
import { usePageScroll } from "@/composables/usePageScroll";
import { assetUrl } from "@/utils/assets";
import {
  compressImage,
  dataUrlByteSize,
  POSTER_IMAGE_MAX_BYTES
} from "@/utils/image";
import AppIcon from "@/components/AppIcon.vue";
import BottomSheet from "@/components/BottomSheet.vue";

defineOptions({ name: "AdminMarketing" });
usePageScroll("AdminMarketing");

const booking = useBookingStore();
const catalog = useCatalogStore();
const session = useSessionStore();
const ui = useUiStore();
const filter = ref("all");
const editorOpen = ref(false);
const preview = ref(null);
const filters = [
  { id: "all", label: "全部" },
  { id: "official", label: "官方海报" },
  { id: "hospital", label: "本院海报" }
];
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
const allPosters = computed(() =>
  booking.posters.filter((item) =>
    session.isAdminViewer
      ? true
      : session.isSuperadmin
      ? item.ownerType === "system"
      : item.ownerType === "system" ||
        (item.ownerType !== "system" &&
          item.hospitalId === session.adminHospitalId)
  )
);
const posters = computed(() =>
  allPosters.value.filter((item) => {
    if (filter.value === "official") return item.ownerType === "system";
    if (filter.value === "hospital") return item.ownerType !== "system";
    return true;
  })
);
const officialCount = computed(
  () => booking.posters.filter((item) => item.ownerType === "system").length
);
const hospitalCount = computed(
  () =>
    booking.posters.filter(
      (item) =>
        item.ownerType !== "system" &&
        item.hospitalId === session.adminHospitalId
    ).length
);
const previewItem = computed(() => preview.value);
const previewOpen = computed({
  get: () => Boolean(preview.value),
  set: (value) => {
    if (!value) preview.value = null;
  }
});

function resolveImage(value) {
  if (!value) return "";
  return /^(data:|blob:|https?:)/.test(value) ? value : assetUrl(value);
}

function posterDesc(item) {
  const map = {
    "poster-brand":
      "以医院品牌、名医团队与三级专家资源为核心，适合活动预热和朋友圈传播。",
    "poster-lecture": "突出临床专家阵容、重点学科覆盖与分层匹配能力。",
    "poster-premium":
      "面向保险高客沙龙与客户答谢会，强调名医面对面与专属策划。",
    "poster-care":
      "从员工健康素养、组织活力到雇主品牌与客户连接，说明企业健康活动价值。"
  };
  return item.desc || map[item.id] || "院方统一制作的展业海报，适合活动邀约与朋友圈传播。";
}

function posterTags(item) {
  if (item.tags?.length) return item.tags;
  return item.ownerType === "system"
    ? ["医院权威", "名医资源", "品牌传播"]
    : ["本院物料", "活动邀约"];
}

function posterEyebrow(item) {
  return item.eyebrow || (item.ownerType === "system" ? "权威主视觉" : "本院宣传");
}

function manageable(item) {
  if (!session.canEditAdmin) return false;
  return session.isSuperadmin
    ? item.ownerType === "system"
    : item.ownerType !== "system" && item.hospitalId === session.adminHospitalId;
}

function openNew() {
  if (!session.canEditAdmin) return;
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
  preview.value = null;
  editorOpen.value = true;
}

function editFromPreview() {
  if (preview.value) edit(preview.value);
}

async function upload(event) {
  const file = event.target.files?.[0];
  event.target.value = "";
  if (!file) return;
  try {
    draft.image = await compressImage(file, {
      maxWidth: 1200,
      maxHeight: 1800,
      quality: 0.82,
      minQuality: 0.58,
      maxBytes: POSTER_IMAGE_MAX_BYTES
    });
    ui.success("海报已载入");
  } catch (error) {
    ui.error(error.message);
  }
}

async function save() {
  if (!draft.title.trim()) return ui.error("请填写海报名称。");
  if (!draft.image) return ui.error("请上传海报图片。");
  if (dataUrlByteSize(draft.image) > POSTER_IMAGE_MAX_BYTES) {
    return ui.error("海报图片超过 2MB，请重新上传。");
  }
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
</script>
