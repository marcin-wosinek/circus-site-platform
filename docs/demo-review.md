# Publish a demo for client review

## Prepare the folder

Give each demo its own folder under `demos/`. Use a short name with lowercase
letters and hyphens, and put the entry page at `index.html`.

```text
demos/
  brussels-mobile-hero/
    index.html
    styles.css
    assets/
      hero.webp
```

Keep the files needed to run the demo together. Use relative URLs such as
`./styles.css` and `./assets/hero.webp` so they load under the GitHub Pages
project path. GitHub Pages serves static files. If your demo needs a build,
put the built files in the demo folder before committing. Include only files
approved for public review.

## Publish and share

1. Commit the demo folder and merge it into `main`.
2. Check that the **Publish demos** workflow succeeded in the repository's
   **Actions** tab.
3. Open the public URL and check that the page and assets load before sharing
   it. The example folder above is served at
   `https://marcin-wosinek.github.io/circus-site-platform/brussels-mobile-hero/`.
   Substitute your folder name for `brussels-mobile-hero`.

The workflow publishes the contents of `demos/`, so the public URL starts
with the demo's folder name after `/circus-site-platform/`. To redeploy
`main` manually, select **Actions → Publish demos → Run workflow**.

## Update and record approval

Merge edits to the same folder to update the demo at the same URL. When the
client approves a version, put the live URL and a GitHub permalink to the
demo folder at the approved commit in the implementation issue. The permalink
preserves the approved files as a reference even after the live demo changes.
