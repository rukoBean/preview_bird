import { createApp } from 'vue'
import { createRouter, createWebHistory } from 'vue-router'
import { shijiuI18n } from '@/i18n/shijiu'
import App from './App.vue'
import PredictionView from './PredictionView.vue'
import PracticeView from './PracticeView.vue'
import CatalogView from './CatalogView.vue'
import StudyView from './StudyView.vue'
import WrongBookView from './WrongBookView.vue'
import './style.css'

const router = createRouter({
  history: createWebHistory(),
  scrollBehavior: () => ({ top: 0 }),
  routes: [
    { path: '/', component: PredictionView, props: { startScreen: true } },
    { path: '/predict', component: PredictionView },
    { path: '/quiz/image', component: PracticeView, props: { initialType: 'image' } },
    { path: '/quiz/audio', component: PracticeView, props: { initialType: 'audio' } },
    { path: '/catalog', component: CatalogView },
    { path: '/study', component: StudyView },
    { path: '/species/:id', component: CatalogView, props: true },
    { path: '/profile', component: WrongBookView },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
})

createApp(App).use(shijiuI18n).use(router).mount('#app')
