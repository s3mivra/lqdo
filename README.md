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

## Sample-kit form

`POST /api/kit` (`api/kit.js`) validates the request and emails it to the trade inbox through [Resend](https://resend.com).

Set these in Vercel, Project Settings, Environment Variables:

| Name | Required | Example |
| --- | --- | --- |
| `RESEND_API_KEY` | yes | `re_...` |
| `KIT_TO_EMAIL` | yes | `trade@yourdomain.com` |
| `KIT_FROM_EMAIL` | yes | `Liquido <kits@yourdomain.com>` (domain verified in Resend) |
| `ALLOWED_ORIGINS` | no | `https://www.yourdomain.com` |

Without them the endpoint answers 503 and the form shows an error. Requests from other origins are refused (CSRF), a hidden field catches bots, and each IP is limited to 5 requests per 10 minutes per function instance.

Tests: `npm test` (Node 20+, no dependencies).
