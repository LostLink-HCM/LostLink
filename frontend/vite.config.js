import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { createInstrumenter } from 'istanbul-lib-instrument'

const combinedCoverage = process.env.FRONTEND_COMBINED_COVERAGE === '1'

function instrumentFrontend() {
  const instrumenter = createInstrumenter({ esModules: true, parserPlugins: ['jsx'] })
  return {
    name: 'frontend-browser-coverage',
    apply: 'build',
    enforce: 'pre',
    transform(code, id) {
      const file = id.split('?')[0].replaceAll('\\', '/')
      if (!file.includes('/src/') || !/\.jsx?$/.test(file)) return null
      const transformed = instrumenter.instrumentSync(code, file)
      return { code: transformed, map: instrumenter.lastSourceMap() }
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [...(combinedCoverage ? [instrumentFrontend()] : []), react(), tailwindcss()],
  server: {
    port: 8080,
  },
  preview: {
    port: 8080,
  },
  // SDK VietMap chỉ có trong component tải lười: khai báo sẵn để Vite không phải gộp lại giữa chừng
  optimizeDeps: {
    include: ['@vietmap/vietmap-gl-js/dist/vietmap-gl.js'],
  },
  build: {
    rolldownOptions: {
      output: {
        // Tách thư viện ít đổi để giữ cache giữa các lần deploy. Chunk sentry chỉ có khi có VITE_SENTRY_DSN
        codeSplitting: {
          // Đường dẫn module luôn dùng "/", kể cả trên Windows
          groups: [
            {
              name: 'react',
              test: /node_modules\/(react|react-dom|scheduler|react-router|react-router-dom)\//,
            },
            { name: 'sentry', test: /node_modules\/@sentry(-internal)?\// },
          ],
        },
      },
    },
    chunkSizeWarningLimit: 800,
  },

  test: {
    include: ['tests/unit/**/*.test.js'],
    environment: 'node',
    coverage: {
      include: combinedCoverage
        ? ['src/**/*.{js,jsx}']
        : [
            'src/lib/user/composePost.js',
            'src/lib/user/homeFeed.js',
            'src/lib/passwordRules.js',
            'src/lib/dateTime.js',
            'src/lib/moderator/reviewPosts.js',
            'src/api/moderatorPosts.js',
            'src/lib/backoffice/posts.js',
            'src/api/backofficePosts.js',
          ],
      all: combinedCoverage,
      reporter: combinedCoverage ? ['json'] : ['text'],
      ...(combinedCoverage
        ? { reportsDirectory: `${process.env.FRONTEND_COVERAGE_TEMP}/vitest` }
        : {}),
    },
  },
})
