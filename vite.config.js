
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

function validateProductionApiOrigin(apiOrigin) {
  if (!apiOrigin) {
    throw new Error('Production builds require VITE_API_URL to be a public HTTPS API origin.')
  }
  let parsedOrigin
  try {
    parsedOrigin = new URL(apiOrigin)
  } catch {
    throw new Error('VITE_API_URL must be an absolute API origin.')
  }
  const isLoopbackHost = (
    parsedOrigin.hostname === 'localhost'
    || parsedOrigin.hostname.endsWith('.localhost')
    || parsedOrigin.hostname === '127.0.0.1'
    || parsedOrigin.hostname === '[::1]'
  )
  if (
    parsedOrigin.protocol !== 'https:'
    || parsedOrigin.username
    || parsedOrigin.password
    || parsedOrigin.pathname !== '/'
    || parsedOrigin.search
    || parsedOrigin.hash
    || isLoopbackHost
  ) {
    throw new Error('Production builds require a credential-free public HTTPS API origin.')
  }
}

export default defineConfig(({ mode, command }) => {
  if (command === 'build') {
    const env = loadEnv(mode, process.cwd(), '')
    validateProductionApiOrigin(env.VITE_API_URL?.trim())
  }

  return {
    plugins: [react()],
    server: {
      open: true
    }
  }
})
