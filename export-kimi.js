const scrape = require('website-scraper').default;
const fs = require('fs');
const path = require('path');

// Colors for beautiful console output
const colors = {
    reset: "\x1b[0m",
    bright: "\x1b[1m",
    green: "\x1b[32m",
    yellow: "\x1b[33m",
    blue: "\x1b[34m",
    magenta: "\x1b[35m",
    cyan: "\x1b[36m",
    red: "\x1b[31m"
};

function logHeader() {
    console.log(`\n${colors.cyan}${colors.bright}====================================================`);
    console.log(`          🚀 KIMI WEBSITE EXPORTER UTILITY          `);
    console.log(`====================================================${colors.reset}\n`);
}

function logSuccess(message) {
    console.log(`${colors.green}${colors.bright}✔ Success:${colors.reset} ${message}`);
}

function logInfo(message) {
    console.log(`${colors.blue}${colors.bright}ℹ Info:${colors.reset} ${colors.cyan}${message}${colors.reset}`);
}

function logWarning(message) {
    console.log(`${colors.yellow}${colors.bright}⚠ Warning:${colors.reset} ${message}`);
}

function logError(message) {
    console.log(`${colors.red}${colors.bright}✖ Error:${colors.reset} ${colors.red}${message}${colors.reset}`);
}

async function main() {
    logHeader();

    // Get command line arguments or use defaults
    const targetUrl = process.argv[2] || 'https://l6k4yg27urcv6.kimi.page';
    const outputDirectory = process.argv[3] || './public/kimi-website';
    const absoluteOutputDir = path.resolve(outputDirectory);

    logInfo(`Target Website:   ${colors.bright}${targetUrl}${colors.reset}`);
    logInfo(`Export Directory: ${colors.bright}${absoluteOutputDir}${colors.reset}`);

    // Validate URL format
    try {
        new URL(targetUrl);
    } catch (e) {
        logError(`Invalid URL provided: "${targetUrl}". Please provide a valid HTTP/HTTPS URL.`);
        process.exit(1);
    }

    // Prepare output directory
    if (fs.existsSync(absoluteOutputDir)) {
        logWarning(`Directory "${outputDirectory}" already exists. Cleaning it up for a fresh export...`);
        try {
            fs.rmSync(absoluteOutputDir, { recursive: true, force: true });
            logSuccess(`Successfully cleared previous export directory.`);
        } catch (err) {
            logError(`Failed to clear existing directory: ${err.message}`);
            process.exit(1);
        }
    }

    logInfo(`\nStarting website-scraper engine...`);
    console.log(`${colors.magenta}Downloading assets (HTML, CSS, Javascript, Images)... This may take a minute.${colors.reset}\n`);

    const startTime = Date.now();

    try {
        const options = {
            urls: [targetUrl],
            directory: absoluteOutputDir,
            // Custom request options to mimic a real browser
            request: {
                headers: {
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                    'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,image/apng,*/*;q=0.8',
                    'Accept-Language': 'en-US,en;q=0.9',
                    'Cache-Control': 'no-cache',
                    'Pragma': 'no-cache'
                }
            },
            // Recursive downloads config - we download local assets but don't follow external domain links
            recursive: true,
            maxDepth: 2,
            urlFilter: function(url) {
                // Only download assets from the same host, or relative files
                try {
                    const targetHost = new URL(targetUrl).hostname;
                    const assetHost = new URL(url).hostname;
                    return assetHost === targetHost || url.startsWith('/') || !url.includes('://');
                } catch(e) {
                    return true; // Relative URLs
                }
            }
        };

        await scrape(options);

        const duration = ((Date.now() - startTime) / 1000).toFixed(1);
        
        console.log(`\n${colors.green}${colors.bright}====================================================`);
        console.log(`🎉 WEBSITE SUCCESSFULLY EXPORTED IN ${duration}s!`);
        console.log(`====================================================${colors.reset}\n`);
        
        logSuccess(`Files saved to: ${colors.bright}${absoluteOutputDir}${colors.reset}`);
        logInfo(`You can open the website by opening: ${colors.bright}${path.join(absoluteOutputDir, 'index.html')}${colors.reset} in any web browser.`);
        logInfo(`Since you are running a Next.js server, you can view it instantly at: ${colors.green}${colors.bright}http://localhost:3000/${colors.reset}\n`);
        
    } catch (err) {
        logError(`Scraping failed!`);
        console.log(`\n${colors.yellow}${colors.bright}💡 Troubleshooting details:${colors.reset}`);
        
        if (err.message && err.message.includes('404')) {
            console.log(`  • The server responded with a ${colors.red}404 Not Found${colors.reset} status code.`);
            console.log(`  • This typically means that this specific temporary Kimi website page has ${colors.bright}expired${colors.reset} or been deleted.`);
            console.log(`  • AI-generated pages on platforms like Kimi have short lifespans or session restrictions.`);
            console.log(`  • ${colors.green}Fix:${colors.reset} Generate a new website page preview link inside Kimi, copy it, and run:`);
            console.log(`    ${colors.cyan}npm run export -- <NEW_KIMI_URL>${colors.reset}`);
        } else {
            console.log(`  • Error details: ${err.message || err}`);
            console.log(`  • Please check your internet connection or verify if the website is accessible in your normal browser.`);
        }
        console.log();
        process.exit(1);
    }
}

main();
