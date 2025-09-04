import index from '@/view/index.vue'
import type {RouteRecordRaw} from "vue-router";

export const routes:Array<RouteRecordRaw> = [
    {
        path: '/',
        name: '/',
        redirect: '/index',
    },
    {
        name:'index',
        path: '/index',
        component: index,
        meta: {
            title: '首页'
        }
    }
];