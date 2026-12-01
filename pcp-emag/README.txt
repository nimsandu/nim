2029 CHEMISTRY E-MAGAZINE: DEPLOY NOTES
=======================================
Upload this whole folder to the place the magazine will live. index.html is the page;
the other files are the favicon, app icons, social preview image, manifest and SEO files.
index.html also works on its own (double-click) but the icons/preview only appear once hosted.

CHECK THESE 4 THINGS BEFORE GOING LIVE
1. Page URL. The magazine lives at  https://nimaat.top/pcp-emag/  (branding, join links and the organization data stay on pasinduchammikachemistry.net)
   The domain comes from the QR code on the back cover (it points to .../2029). If the magazine
   will be at a different path, find/replace that one string in index.html, robots.txt and
   sitemap.xml:
     sed -i 's#pasinduchammikachemistry.net/magazine/#YOUR-DOMAIN/YOUR-PATH/#g' index.html robots.txt sitemap.xml
   (robots.txt only matters if this folder is the site root; otherwise put the Sitemap line in the root robots.txt.)
2. Event date. The cover prints "Dec 19, Saturday 8.30AM-11.00AM" with no year. I used 19 Dec 2026
   (a Saturday) in the Event structured data. Edit or delete the "Event" block in index.html
   (search for "startDate") once the date has passed or if it is wrong.
3. Social links. The sameAs links (YouTube, Facebook, Instagram, TikTok) are built from the handle
   printed in the magazine (@pasinduchammikachemistry). Open each one and confirm it resolves.
4. The "Join the class" button links to https://pasinduchammikachemistry.net/2029 (the back cover QR target).

TEST AFTER UPLOAD
- Social preview: https://developers.facebook.com/tools/debug/  (also what WhatsApp uses)
- Structured data: https://search.google.com/test/rich-results
- Then submit sitemap.xml in Google Search Console.

EDITING THE JOINED SPREADS (enlarge as one picture)
Search index.html for  var JOINED=  . Numbers are page index = printed page + 1.

END-OF-MAGAZINE POPUP
Countdown target + class times: search index.html for  CD_TARGET  (intro session date/time) and the
two chips under  class="chips"  (intro session, then Thursdays 3.00-6.30 PM). When the intro date passes,
the countdown and the intro chip hide themselves automatically.
