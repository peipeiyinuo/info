import { routes } from './viewPaths.ts'
import { createRouter, createWebHashHistory } from 'vue-router';

// 创建路由实例
const router = createRouter({
    history: createWebHashHistory(), // 使用 HTML5 哈嘻模式
    routes,
});
// 导出路由实例
export default router;