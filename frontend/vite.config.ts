
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { catalogBuild } from './catalogBuild.ts'

export default defineConfig({
    base: process.env.VITE_BASE_PATH || '/',
    plugins: [
        react(),
        tailwindcss(),
        catalogBuild(),
    ],
})
