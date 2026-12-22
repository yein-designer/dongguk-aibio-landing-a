// 사이트맵: 검색에 나와야 하는 페이지는 랜딩(/) 하나. 배포 주소는 site.ts 한 곳에서 바꾼다
import { site } from '../data/site';

export function GET() {
  const loc = new URL('/', site.배포주소.값).href;
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${loc}</loc></url>\n</urlset>\n`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
}
