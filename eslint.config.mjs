import js from '@eslint/js';
import { defineConfig, globalIgnores } from 'eslint/config';
import shared from '@v-inveztor/config-eslint';

export default defineConfig([
  globalIgnores([
    '**/.next/**',
    '**/dist/**',
    '**/dist-test/**',
    '**/next-env.d.ts',
    '**/generated/**',
    'apps/web/**',
    'apps/frontend/**',
  ]),
  {
    files: ['**/*.mjs'],
    extends: [js.configs.recommended],
    languageOptions: { globals: { console: 'readonly', process: 'readonly', URL: 'readonly' } },
  },
  { files: ['**/*.ts'], extends: [shared] },
]);
