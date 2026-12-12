import astro from 'eslint-plugin-astro';
import tseslint from 'typescript-eslint';

export default [
  { ignores: ['.astro/**', 'dist/**'] },
  ...tseslint.configs.recommended,
  ...astro.configs['flat/recommended'],
];
