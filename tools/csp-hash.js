const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

// Resolves relative to this file so it works from any directory.
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');

// Executable inline scripts only. type="application/ld+json" is a data block,
// is never executed, and is therefore not subject to script-src.
const re = /<script(?![^>]*\bsrc=)(?![^>]*type=["']application\/ld\+json["'])[^>]*>([\s\S]*?)<\/script>/gi;
let m, i = 0;
const hashes = [];
while ((m = re.exec(html))) {
    i++;
    const body = m[1];
    const h = crypto.createHash('sha256').update(body, 'utf8').digest('base64');
    hashes.push(h);
    console.log(`--- inline script #${i} (${body.length} chars) ---`);
    console.log(`sha256-${h}`);
    console.log(body.trim().split('\n').map(l => '    ' + l).join('\n'));
    console.log('');
}
console.log('=== CSP script-src hash list ===');
console.log(hashes.map(h => `'sha256-${h}'`).join(' '));

// sanity: confirm what script tags exist
console.log('\n=== all script tags ===');
[...html.matchAll(/<script[^>]*>/gi)].forEach(t => console.log('  ' + t[0]));
