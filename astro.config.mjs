// @ts-check
import { defineConfig } from 'astro/config';

// https://astro.build/config
export default defineConfig({
  // CSS를 페이지 안에 넣어 첫 화면이 CSS 파일을 기다리지 않게 한다 (Lighthouse 성능)
  build: { inlineStylesheets: 'always' },
});
