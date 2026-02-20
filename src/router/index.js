import { createRouter, createWebHashHistory } from 'vue-router'
import Login from '../views/Login.vue'
import Register from '../views/Register.vue'
import First from '../views/First.vue'
import Stats from '../views/Stats.vue'
import Catalog from '../views/Diary/Catalog.vue'
import Create from '../views/Diary/Create.vue'
import Detail from '../views/Diary/Detail.vue'

const routes = [
    {
        path: '/',
        redirect: '/first'  // 根路径重定向到首页
    },
    {
        path: '/login',
        name: 'Login',
        component: Login
    },
    {
        path: "/register",
        name: 'Register',
        component: Register
    },
    {
        path: "/first",
        name: 'First',
        component: First,

    },
    {
        path: "/stats",
        name: 'Stats',
        component: Stats,
        // 配置路由元信息，配合全局路由守卫使用,值为true，需要登录
        meta: { requiresAuth: true }
    },
    {
        path: "/catalog",
        name: 'Catalog',
        component: Catalog,
        meta: { requiresAuth: true }
    },
    {
        path: "/create",
        name: 'Create',
        component: Create,
        meta: { requiresAuth: true }
    },
    {
        path: "/detail",
        name: 'Detail',
        component: Detail,
        meta: { requiresAuth: true }
    }
]

const router = createRouter({
    history: createWebHashHistory(),
    routes  // 注意这里要使用 routes
})

router.beforeEach((to, from, next) => {
    const isLoggedIn = localStorage.getItem('isLoggedIn') === 'true';
    const requiresAuth = to.matched.some(record => record.meta.requiresAuth);
    
    if (requiresAuth && !isLoggedIn) {
        // 需要登录但是没登录，跳转到登录页
        next('/login');
    } else if (to.path === '/login' && isLoggedIn) {
        // 已登录状态下访问登录页，跳转到首页
        next('/first');
    } else {
        next();
    }
})


function loginDone() {
    localStorage.setItem('token', 'from server')
    localStorage.setItem('user', 'user data')
}

function CheckLogin() {
    const token = localStorage.getItem('token') 
    const user = localStorage.getItem('user')   

    // 如果token和user都存在，说明已登录
    return !!(token && user) //返回的是布尔值，进行了两次取反
}

function logout() {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
}

// 导出 router 实例，而不是 routes 数组
export default router