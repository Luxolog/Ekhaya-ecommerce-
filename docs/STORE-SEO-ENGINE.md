# Ekhaya Store SEO Engine

## Foundation
- Store-specific metadata, canonical URLs, Open Graph and Twitter cards.
- Product-specific metadata and Product JSON-LD structured data.
- Store-level OnlineStore JSON-LD structured data.
- Root robots.txt and sitemap.xml endpoints.
- Sitemap entries for store home, collections and products.

## Launch requirements
1. Set NEXT_PUBLIC_APP_URL to the canonical Hub origin.
2. Custom-domain routing must provide the merchant's verified canonical host before canonical URLs switch to custom domains.
3. Connect merchants to Google Search Console and submit their sitemap.
4. Verify sitemap queries return only publicly published stores and products under production RLS policies.
5. Validate structured data with Google's Rich Results Test and inspect crawl/index status in Search Console.

SEO improves discoverability but does not guarantee rankings or indexing. Content quality, site performance, backlinks and search demand remain important.
