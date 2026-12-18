# Liquido

Static site for Liquido syrups. No build step.

- `index.html`: page markup, styles and UI script
- `scene3d.js`: three.js product scene (vendored in `vendor/`, loaded through an import map)
- `privacy.html`: privacy policy
- `vercel.json`: headers and caching for Vercel

Local preview:

```bash
python3 -m http.server 8080
```

Deploy on Vercel: import the repository, choose the "Other" preset, leave the build command empty.
