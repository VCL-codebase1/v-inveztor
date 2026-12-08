import { defineConfig, globalIgnores } from 'eslint/config';
import next from '@next/eslint-plugin-next';
import hooks from 'eslint-plugin-react-hooks';
import shared from '@v-inveztor/config-eslint';

export default defineConfig([
  globalIgnores(['.next/**', 'next-env.d.ts', 'coverage/**']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [shared, next.configs['core-web-vitals'], hooks.configs.flat.recommended],
  },
]);
