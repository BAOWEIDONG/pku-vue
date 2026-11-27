import { createApp } from "vue";
import { createPinia } from "pinia";
import App from "./App.vue";
import router from "./router";
import { ensureSeedData } from "./data/bootstrap";
import { useSessionStore } from "./stores/session";
import "./assets/legacy-ui.css";
import "./assets/app.css";

ensureSeedData();

const app = createApp(App);
const pinia = createPinia();
app.use(pinia);
app.use(router);

const session = useSessionStore(pinia);
session.hydrate();

app.mount("#app");
