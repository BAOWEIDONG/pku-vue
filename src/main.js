import { createApp } from "vue";
import { createPinia } from "pinia";
import App from "./App.vue";
import router, {
  prefetchPrimaryRoutes,
  redirectStartupEntry
} from "./router";
import { ensureDemoRecords, ensureSeedData } from "./data/bootstrap";
import { useSessionStore } from "./stores/session";
import { useCatalogStore } from "./stores/catalog";
import { useBookingStore } from "./stores/booking";
import { isApiMode } from "./config/runtime";
import { onUnauthorized } from "./services/http";
import { initializeFontScale } from "./composables/useFontScale";
import "./assets/legacy-ui.css";
import "./assets/app.css";
import "./assets/components/app-select.css";

initializeFontScale();

if (!isApiMode()) {
  ensureSeedData();
  ensureDemoRecords();
}

if ("scrollRestoration" in window.history) {
  window.history.scrollRestoration = "manual";
}

const BOOT_STARTED_AT = performance.now();
const MIN_BOOT_MS = isApiMode() ? 0 : 420;

function waitForBootScreen() {
  if (!MIN_BOOT_MS) return Promise.resolve();
  const remaining = MIN_BOOT_MS - (performance.now() - BOOT_STARTED_AT);
  if (remaining <= 0) return Promise.resolve();
  return new Promise((resolve) => window.setTimeout(resolve, remaining));
}

const app = createApp(App);
const pinia = createPinia();
app.use(pinia);
app.use(router);

const session = useSessionStore(pinia);

onUnauthorized(() => {
  session.clearLocalSession();
  const current = router.currentRoute.value;
  const isAdminArea = current.path.startsWith("/admin");
  router.replace(
    isAdminArea
      ? { name: "AdminLogin", query: { redirect: current.fullPath } }
      : { name: "Login", query: { redirect: current.fullPath } }
  );
});

async function bootstrap() {
  if (!isApiMode()) {
    session.hydrate();
    await waitForBootScreen();
    app.mount("#app");
    schedulePrefetch();
    return;
  }
  try {
    await session.hydrate();
    const catalog = useCatalogStore(pinia);
    const booking = useBookingStore(pinia);
    await catalog.hydrateApi();
    if (session.isClientLoggedIn || session.isAdminLoggedIn) {
      await booking.hydrateApi();
    }
  } catch (error) {
    console.error("初始化接口数据失败", error);
  }
  await waitForBootScreen();
  app.mount("#app");
  await router.isReady();
  await redirectStartupEntry();
  schedulePrefetch();
}

function schedulePrefetch() {
  if (document.readyState === "complete") {
    window.setTimeout(prefetchPrimaryRoutes, 600);
    return;
  }
  window.addEventListener("load", prefetchPrimaryRoutes, { once: true });
}

bootstrap();
