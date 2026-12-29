# Approved preview: Who Killed My Salary?

`index.html` and `room.js` are the exact preview Vedii approved on 2026-12-29. They are the reference for look, camera, light and wording. Nothing in the app imports them.

To run it, serve this folder with the images from `public/case` available as `tex/`:

```bash
mkdir -p /tmp/case && cp docs/reference/who-killed-my-salary/{index.html,room.js} /tmp/case/ && cp -r public/case /tmp/case/tex
npx serve /tmp/case
```

Add `?who=rent&shot=7` to freeze one moment. `who` is `rent`, `food` or `week`, and `shot` runs from 0 to 12.
