# Tubeworth: YouTube earnings calculator with live channel lookup

Files: `index.html` (the site), `api/channel.js` (reads a channel from the YouTube Data API), `api/rates.js` (daily exchange rates), `package.json`.

## 1. Get a free YouTube API key (5 minutes)
1. Go to console.cloud.google.com and create a project.
2. Open APIs & Services, Library, search "YouTube Data API v3", press Enable.
3. Open Credentials, Create credentials, API key. Under key restrictions choose "API restrictions" and pick only YouTube Data API v3.
4. Keep the key secret. It only goes in the server setting below, never in index.html.

## 2. Deploy free on Vercel
1. Create a free account at vercel.com and a GitHub account.
2. Upload this folder to a new GitHub repository (GitHub, New repository, "uploading an existing file").
3. In Vercel choose Add New, Project, import the repository, and press Deploy.
4. In Project Settings, Environment Variables, add `YOUTUBE_API_KEY` with your key, then redeploy.
5. Open your `yourproject.vercel.app` link and test with a channel @handle.

## 3. Quota and cost
The free quota is 10,000 units a day. A lookup by @handle or link costs about 6 units, so roughly 1,600 lookups a day. Searching by plain name costs 100 units more, so tell users to paste the @handle or link. Results are cached for 6 hours, so repeat lookups of the same channel cost nothing.

## 4. Your own domain
Buy a .com or .in at Namecheap, GoDaddy or Cloudflare (a few hundred rupees a year). In Vercel, Settings, Domains, add it and follow the DNS steps.

## 5. Earning
- Affiliate links: add to the "What can improve" tips and below the results (vidIQ, TubeBuddy, editing tools, microphones). Disclose them as affiliate links.
- AdSense: apply at adsense.google.com once the site is on your own domain and has real content pages. Replace the "Advertisement" box in index.html with the ad code they give you.

## 6. Search ranking (SEO)
Aim for narrow searches first: "YouTube earnings calculator India", "YouTube RPM for education channels", one page per country and per niche. Submit the site in Google Search Console, add a sitemap, and write short explainer pages beside the tool.

## Limits to keep honest
Public data gives subscribers, views and uploads. Retention, click-through rate, members and sponsorships are private, so the tool shows estimates, labelled as such.
