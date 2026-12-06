
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({

    devtools: {
        apply: 'serve',
    },

    plugins: [react()],

    server: {
        open: true,
        port: 5173,
        strictPort: true,

        proxy: {
            '/api': {
                target: 'http://localhost:8122',
                changeOrigin: true,
            },
        },
    },
})
