import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// GitHub Pages-er jonno base path.
// REPO_NAME er jaygay tomar repository-r nam bosao, jemon '/my-portfolio/'.
// Jodi username.github.io naam-er root site hoy, tahole base: '/' koro.
export default defineConfig({
  plugins: [react()],
  base: '/REPO_NAME/',
})
