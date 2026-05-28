import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
// @ts-ignore
import scrape from 'website-scraper';

export async function POST(request: Request) {
  try {
    const { url } = await request.json();

    if (!url) {
      return NextResponse.json({ error: 'URL is required' }, { status: 400 });
    }

    // Validate URL format
    try {
      new URL(url);
    } catch (e) {
      return NextResponse.json({ error: 'Invalid URL format' }, { status: 400 });
    }

    // Bulletproof resolution of website-scraper function for Next.js / Turbopack
    let scrapeFn = scrape;
    if (typeof scrapeFn !== 'function' && (scrapeFn as any)?.default) {
      scrapeFn = (scrapeFn as any).default;
    }
    if (typeof scrapeFn !== 'function') {
      try {
        // @ts-ignore
        const websiteScraperModule = require('website-scraper');
        scrapeFn = websiteScraperModule.default || websiteScraperModule;
        if (typeof scrapeFn !== 'function' && (scrapeFn as any)?.default) {
          scrapeFn = (scrapeFn as any).default;
        }
      } catch (e) {}
    }

    if (typeof scrapeFn !== 'function') {
      throw new Error(`website-scraper export could not be resolved as a function. Resolved type: ${typeof scrapeFn}`);
    }

    const outputDirectory = path.join(process.cwd(), 'public', 'kimi-website');

    // Prepare output directory by cleaning it up
    if (fs.existsSync(outputDirectory)) {
      try {
        fs.rmSync(outputDirectory, { recursive: true, force: true });
      } catch (err: any) {
        return NextResponse.json({ error: `Failed to clear directory: ${err.message}` }, { status: 500 });
      }
    }

    const options = {
      urls: [url],
      directory: outputDirectory,
      request: {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,image/apng,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.9',
          'Cache-Control': 'no-cache',
          'Pragma': 'no-cache'
        }
      },
      recursive: true,
      maxDepth: 2,
      urlFilter: function(assetUrl: string) {
        try {
          const targetHost = new URL(url).hostname;
          const assetHost = new URL(assetUrl).hostname;
          return assetHost === targetHost || assetUrl.startsWith('/') || !assetUrl.includes('://');
        } catch(e) {
          return true; // Relative URLs
        }
      }
    };

    await scrapeFn(options);

    // Verify if we actually got a 404 page inside the downloaded content
    const indexPath = path.join(outputDirectory, 'index.html');
    let is404 = false;
    
    if (fs.existsSync(indexPath)) {
      const htmlContent = fs.readFileSync(indexPath, 'utf8');
      if (htmlContent.includes('<title>404</title>') || htmlContent.includes('404 Page Not Found')) {
        is404 = true;
      }
    }

    return NextResponse.json({ 
      success: true, 
      message: 'Website successfully exported!',
      is404: is404
    });

  } catch (error: any) {
    console.error('Scraping API Error:', error);
    return NextResponse.json({ 
      error: error.message || 'An error occurred during scraping' 
    }, { status: 500 });
  }
}
