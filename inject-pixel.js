const fs = require('fs');

try {
  // 1. Read global.js to find the Client's specific Pixel ID and STORE_ID
  const globalJs = fs.readFileSync('global.js', 'utf8');
  const match = globalJs.match(/const\s+META_PIXEL_ID\s*=\s*["'](\d+)["']/);
  
  if (!match || !match[1]) {
    console.log("No Meta Pixel ID found in global.js. Skipping injection.");
    process.exit(0);
  }
  
  const pixelId = match[1];
  const storeMatch = globalJs.match(/const\s+STORE_ID\s*=\s*["']([^"']*)["']/);
  const storeId = (storeMatch && storeMatch[1]) ? storeMatch[1] : '';
  const safeStoreId = storeId.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
  
  console.log(`Found Pixel ID: ${pixelId} (Store: ${storeId || 'default'}). Hardcoding into HTML files...`);
  
  // 2. Hardcoded Meta Pixel script with Real-Data Manual Advanced Matching + <noscript>
  const pixelScript = `
    <!-- AUTO-INJECTED META PIXEL -->
    <script>
    !function(f,b,e,v,n,t,s)
    {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
    n.callMethod.apply(n,arguments):n.queue.push(arguments)};
    if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
    n.queue=[];t=b.createElement(e);t.async=!0;
    t.src=v;s=b.getElementsByTagName(e)[0];
    s.parentNode.insertBefore(t,s)}(window, document,'script',
    'https://connect.facebook.net/en_US/fbevents.js');
    (function() {
      var amData = {};
      try {
        var sp = '${safeStoreId}';
        var rawPhone = localStorage.getItem(sp + 'order_phone') || localStorage.getItem(sp + 'saved_phone') || '';
        var rawName = localStorage.getItem(sp + 'order_name') || localStorage.getItem(sp + 'saved_name') || '';
        var cleanPhone = String(rawPhone).replace(/[^0-9]/g, '');
        if (cleanPhone.length === 11 && cleanPhone.indexOf('01') === 0) {
          cleanPhone = '88' + cleanPhone;
        }
        if (cleanPhone.length >= 11) {
          amData.ph = cleanPhone;
        }
        var cleanName = String(rawName).trim().toLowerCase().replace(/\\s+/g, ' ');
        if (cleanName) {
          var parts = cleanName.split(' ');
          if (parts[0]) amData.fn = parts[0];
          if (parts.length > 1) amData.ln = parts.slice(1).join('');
        }
      } catch (e) {}
      if (amData.ph || amData.fn) {
        amData.country = 'bd';
        window.__metaAmInitialized = true;
        fbq('init', '${pixelId}', amData);
      } else {
        window.__metaAmInitialized = false;
        fbq('init', '${pixelId}');
      }
    })();
    fbq('track', 'PageView');
    </script>
    <noscript><img height="1" width="1" style="display:none" src="https://www.facebook.com/tr?id=${pixelId}&ev=PageView&noscript=1"/></noscript>
    <!-- END AUTO-INJECTED META PIXEL -->
    </head>`;
  
  // 3. Loop through all HTML files
  const htmlFiles = ['index.html', 'product.html', 'checkout.html', 'thankyou.html'];
  
  htmlFiles.forEach(file => {
    if (fs.existsSync(file)) {
      let html = fs.readFileSync(file, 'utf8');
      
      // Strip any previous auto-injected pixel to prevent duplicates
      html = html.replace(/<!-- AUTO-INJECTED META PIXEL -->[\s\S]*?<!-- END AUTO-INJECTED META PIXEL -->\s*<\/head>/g, '</head>');
      
      // Inject the fresh pixel into the head
      html = html.replace('</head>', pixelScript);
      
      fs.writeFileSync(file, html);
      console.log(`Successfully hardcoded Pixel into ${file}`);
    }
  });
  
} catch (error) {
  console.error("Error injecting pixel:", error);
}