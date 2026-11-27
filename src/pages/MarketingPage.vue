<template>
  <div class="screen marketing-screen">
    <PageHeader
      title="展业物料"
      eyebrow="名医入企 · 分享海报"
      subtitle="统一海报由平台与医院运营配置，分享二维码直达预约"
      fallback="/me"
    />
    <section class="marketing-intro section-gutter">
      <span><AppIcon name="image" :size="23" /></span>
      <div>
        <strong>分享服务价值，而不是系统界面</strong>
        <p>海报聚焦专家权威、到企服务能力与真实履约医院。二维码动态指向预约入口。</p>
      </div>
    </section>
    <div class="poster-grid section-gutter">
      <article v-for="poster in posters" :key="poster.id" class="poster-card">
        <div class="poster-card__image" @click="preview(poster)">
          <img :src="assetUrl(poster.image)" :alt="poster.title" loading="lazy" />
          <span><AppIcon name="search" :size="20" /></span>
          <em>{{ poster.ownerType === "system" ? "平台公共" : "本院专属" }}</em>
        </div>
        <div class="poster-card__copy">
          <strong>{{ poster.title }}</strong>
          <div>
            <button type="button" @click="preview(poster)">
              <AppIcon name="image" :size="15" /> 预览
            </button>
            <button type="button" @click="download(poster)">
              <AppIcon name="download" :size="15" /> 下载
            </button>
            <button type="button" @click="share(poster)">
              <AppIcon name="share" :size="15" /> 分享
            </button>
          </div>
        </div>
      </article>
    </div>
    <EmptyState
      v-if="!posters.length"
      title="暂无可用海报"
      description="请联系医院运营或平台超级管理员配置展业物料。"
      icon="image"
    />
    <BottomSheet
      v-model="previewOpen"
      title="海报预览"
      eyebrow="二维码已嵌入预约入口"
      full
    >
      <div class="poster-preview">
        <img :src="previewUrl" alt="" />
      </div>
      <template #footer>
        <button type="button" class="btn btn--ghost" @click="download(activePoster)">
          保存图片
        </button>
        <button type="button" class="btn btn--primary" @click="share(activePoster)">
          分享海报
        </button>
      </template>
    </BottomSheet>
  </div>
</template>

<script setup>
import { computed, ref } from "vue";
import QRCode from "qrcode";
import { useBookingStore } from "@/stores/booking";
import { useCatalogStore } from "@/stores/catalog";
import { useUiStore } from "@/stores/ui";
import { assetUrl } from "@/utils/assets";
import AppIcon from "@/components/AppIcon.vue";
import PageHeader from "@/components/PageHeader.vue";
import BottomSheet from "@/components/BottomSheet.vue";
import EmptyState from "@/components/EmptyState.vue";

const booking = useBookingStore();
const catalog = useCatalogStore();
const ui = useUiStore();
const previewOpen = ref(false);
const activePoster = ref(null);
const previewUrl = ref("");
const posters = computed(() =>
  booking.posters.filter(
    (poster) =>
      poster.active !== false &&
      (!poster.hospitalId || poster.hospitalId === catalog.currentHospital?.id)
  )
);

function bookingUrl() {
  const base = `${window.location.origin}${import.meta.env.BASE_URL}`;
  return `${base}#/booking`;
}

async function compose(poster) {
  const image = new Image();
  image.crossOrigin = "anonymous";
  image.src = assetUrl(poster.image);
  await new Promise((resolve, reject) => {
    image.onload = resolve;
    image.onerror = reject;
  });
  const canvas = document.createElement("canvas");
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  const ctx = canvas.getContext("2d");
  ctx.drawImage(image, 0, 0);
  const qr = await QRCode.toCanvas(bookingUrl(), {
    width: Math.max(130, Math.round(canvas.width * 0.14)),
    margin: 1,
    color: { dark: "#071f4b", light: "#ffffff" }
  });
  const qrSize = qr.width;
  const pad = Math.round(canvas.width * 0.025);
  const x = canvas.width - qrSize - pad * 2;
  const y = canvas.height - qrSize - pad * 2;
  ctx.fillStyle = "rgba(255,255,255,.96)";
  roundRect(ctx, x - pad, y - pad, qrSize + pad * 2, qrSize + pad * 2, pad);
  ctx.fill();
  ctx.drawImage(qr, x, y);
  return canvas.toDataURL("image/jpeg", 0.9);
}

function roundRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
}

async function preview(poster) {
  try {
    activePoster.value = poster;
    previewUrl.value = await compose(poster);
    previewOpen.value = true;
  } catch {
    ui.error("海报加载失败，请稍后重试。");
  }
}

async function download(poster) {
  try {
    const url = poster?.id === activePoster.value?.id && previewUrl.value
      ? previewUrl.value
      : await compose(poster);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${poster.title}.jpg`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    ui.success("海报已保存");
  } catch {
    ui.error("保存失败，请长按图片保存。");
  }
}

async function share(poster) {
  try {
    const dataUrl = await compose(poster);
    const blob = await (await fetch(dataUrl)).blob();
    const file = new File([blob], `${poster.title}.jpg`, { type: "image/jpeg" });
    if (navigator.canShare?.({ files: [file] })) {
      await navigator.share({
        title: "名医入企 · 企业健康服务",
        text: "北大医疗名医入企：把医学专家请到企业身边。",
        files: [file]
      });
      return;
    }
    await download(poster);
    ui.toast("当前浏览器不支持直接分享，已保存图片");
  } catch {
    ui.error("分享未完成，请下载后转发。");
  }
}
</script>
