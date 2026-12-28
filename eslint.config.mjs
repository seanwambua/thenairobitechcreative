import nextCoreWebVitals from 'eslint-config-next/core-web-vitals';

/** @type {import('eslint/config').Config[]} */
const config = [
  {
    ignores: ['src/app/generated/**'],
  },
  ...nextCoreWebVitals,
];

export default config;
