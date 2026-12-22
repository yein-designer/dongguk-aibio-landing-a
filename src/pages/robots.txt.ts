// robots.txt: 모든 검색 로봇 허용 + 사이트맵 위치. 지원서 화면은 각 페이지의 noindex로 검색 결과에서 뺀다
import { site } from '../data/site';

export function GET() {
  const sitemap = new URL('/sitemap.xml', site.배포주소.값).href;
  return new Response(`User-agent: *\nAllow: /\n\nSitemap: ${sitemap}\n`, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
