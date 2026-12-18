const baseUrl = (process.env.LIVE_URL || 'https://letterloupe.pages.dev').replace(/\/+$/, '');

async function fetchRoute(path) {
  const url = `${baseUrl}${path}`;
  const res = await fetch(url, { redirect: 'follow' });
  const text = await res.text();
  return { url, status: res.status, headers: res.headers, text };
}

async function main() {
  let failures = 0;
  const pass = (msg) => console.log(`PASS: ${msg}`);
  const fail = (msg) => {
    failures++;
    console.error(`FAIL: ${msg}`);
  };

  // 1. /ads.txt
  const ads = await fetchRoute('/ads.txt');
  const ct = ads.headers.get('content-type') || '';
  const adLine = 'google.com, pub-2329265962864569, DIRECT, f08c47fec0942fa0';
  const matches = ads.text.split(adLine).length - 1;
  if (ads.status === 200 && ct.toLowerCase().includes('text/plain') && matches === 1) {
    pass(`/ads.txt returns 200, content-type "${ct}", and publisher line once`);
  } else {
    fail(`/ads.txt check failed (status=${ads.status}, content-type="${ct}", matches=${matches})`);
  }

  // 2. Core routes return 200
  const routes = [
    '/',
    '/five-letter/',
    '/finder/',
    '/anagram/',
    '/word-checker/',
    '/words/',
    '/words/5-letter/starting-with-a/',
    '/word-stats/',
    '/about/',
    '/contact/',
    '/privacy/',
    '/terms/',
    '/more/',
    '/robots.txt',
    '/llms.txt',
    '/sitemap-index.xml',
  ];

  for (const route of routes) {
    const res = await fetchRoute(route);
    if (res.status === 200) {
      pass(`${route} -> 200`);
    } else {
      fail(`${route} -> ${res.status}`);
    }
  }

  // 3. Unknown route returns 404
  const missing = await fetchRoute('/definitely-missing-route-check/');
  if (missing.status === 404) {
    pass('/definitely-missing-route-check/ -> 404');
  } else {
    fail(`/definitely-missing-route-check/ expected 404, got ${missing.status}`);
  }

  if (failures > 0) {
    console.error(`\ncheck:live failed with ${failures} error(s).`);
    process.exit(1);
  }
  console.log('\ncheck:live passed.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
