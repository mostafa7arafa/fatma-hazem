/// <reference types="vitest/config" />
import { getViteConfig } from 'astro/config';

export default getViteConfig({
  test: {
    include: ['tests/unit/**/*.test.ts'],
    globalSetup: ['./tests/setup/build.ts'],
    env: {
      BASE_URL: '/fatma-hazem/',
    },
  },
});
