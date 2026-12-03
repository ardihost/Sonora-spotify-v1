# SONORA — Netlify Edition

SONORA is a static website with a Netlify Function backend. It does not need a continuously running Node.js server or a Pterodactyl allocation.

## Project structure

```text
sonora/
├── index.html
├── netlify.toml
├── package.json
├── fotoyt.png
└── netlify/
    └── functions/
        └── search.js
```

## Deploy (easiest: Netlify manual deploy)

1. Extract this ZIP on your device.
2. Open <https://app.netlify.com/drop> and sign in or create a Netlify account.
3. Drag the extracted `sonora-netlify` folder (the folder containing `index.html` and `netlify.toml`) onto the deploy area.
4. Netlify will publish the static site and give it a `*.netlify.app` address.

**Important:** Manual drag-and-drop deploys static files but does not reliably build/deploy Functions from a local folder. For the API search to work, deploy through Git instead:

## Deploy with GitHub (required for the backend function)

1. Create a GitHub repository, for example `sonora-spotify`.
2. Upload all files and folders from this project. Make sure `netlify/functions/search.js` and `netlify.toml` are at the repository root in the correct structure.
3. In Netlify, choose **Add new project → Import an existing project**.
4. Connect GitHub and select the `sonora-spotify` repository.
5. Build settings:
   - Build command: leave empty (or `npm run build` is not required).
   - Publish directory: `.`
   - Functions directory: `netlify/functions` (also configured in `netlify.toml`).
6. Click **Deploy** and wait for the deploy to finish.
7. Open the generated `https://your-site-name.netlify.app` address.

## Test

Open this path on your deployed site:

```text
https://your-site-name.netlify.app/.netlify/functions/search
```

A `405 Method not allowed` response is expected in a browser because the function accepts POST requests. The website search form sends the required POST request automatically.

## Local testing (optional)

Requires Node.js 18+ and Netlify CLI:

```bash
npm install -g netlify-cli
netlify dev
```

Then open the local URL printed by Netlify CLI (usually `http://localhost:8888`).

## Notes

- The function calls `https://musicfab.io/api/spotify` as the third-party metadata/download provider. SONORA does not control that service's uptime, response format, rate limits, or terms.
- The provider may change its API or block requests. If that happens, the search feature can stop working even while the Netlify deployment itself is healthy.
- Netlify Functions have execution and usage limits. The function uses a 25-second upstream timeout to return a readable error instead of hanging indefinitely.
- This project does not contain Spotify audio files. Use third-party download links only for content you are authorized to access and download.
- No Spotify API key is required by the current third-party integration.
