# Justin Goulet · [tizzle.dev](https://tizzle.dev)

Use Node 22.12 or newer. Run `npm run dev` to build and serve at http://127.0.0.1:4173. Restart after edits. Run `npm test` for the build and regression checks. Netlify publishes `dist` and serves the products function. CrossCrew’s support form and legal pages remain static in `public/crosscrew`.

## Publishing projects

Edit `content/projects.json` for curated descriptions, tags and links. Set featured to true for the home page. Keep previous work in the archive when a listing closes. Former store links document the published app and may return 404.

On Netlify, visitors load a public catalog cached for six hours. Local preview and offline builds use the curated catalog only.

- Apple discovery checks the US storefront for the two configured bundle IDs. Once CrossCrew appears, its numeric artist ID identifies the publisher for additional apps. Set APPLE_PUBLISHER_ID in Netlify to explicitly select a developer before that first release. Matching entries gain a store link and version. Apple results are limited to 200.
- To feature another product, add the GitHub topic `portfolio-product` to an original, public, unarchived jstngoulet repository. Up to 100 matching repositories appear. Use the same title for a matching curated project or app.
- Products without either publication signal need a curated entry. The feed never writes to the repository. If a provider fails, its automatic entries may disappear until the cache refreshes.

Production uses the existing Google Tag Manager container and sends portfolio_click events to the data layer. Configure destinations in GTM. The old localhost registration and unconfigured Firebase clients are no longer used.

## LinkedIn recommendations

Download the **Recommendations Received** CSV from LinkedIn’s data export. Keep the archive and CSV outside this repository, especially outside public and dist. With Python 3 installed, run the following from the portfolio directory.

```sh
npm run import:linkedin -- "$HOME/Downloads/Recommendations Received.csv"
# Review names, visibility and excerpts before saving
npm run import:linkedin -- "$HOME/Downloads/Recommendations Received.csv" --write
git diff -- content/reviews.json
npm test
```

The first command previews additions. The second appends to content/reviews.json without modifying existing quotes or links. The importer skips repeats by author and date or author and text, and skips unrecognized or hidden statuses. For files without visibility information, review the entries yourself before publishing. Add missing LinkedIn profile URLs manually if desired. The importer never uploads the CSV. Only deploy the built dist folder.

## CrossCrew subscription prices

The homepage, Plus and terms pages load `/.netlify/functions/crosscrew-prices`. The function reads the US App Store listing for 6852985073 and matches the exact display names CrossCrew Plus Monthly and CrossCrew Plus Yearly. No credentials are sent to the browser. Netlify caches a complete pair for 15 minutes and an unavailable result for two minutes. The browser cache lasts one minute.

Before launch, or if Apple omits either price, changes its page structure or renames a plan, the pages direct visitors to in-app pricing. Check the endpoint for both values at launch and after renaming products. This uses public storefront markup, not an App Store Connect API contract. The static preview server shows the fallback.
