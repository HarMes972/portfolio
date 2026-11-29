# Portfolio (multi-page)

Pages: `index.html` (Home), `about.html`, `projects.html`, `contact.html`
- `style.css`, `script.js`: shared by all pages
- `data.json`: content for Home and the project cards
- `admin.html`: content edit panel (not linked in the menu)
- `images/`: project screenshots

Run locally: `python -m http.server` then open http://localhost:8000
(Opening index.html by double-click will not load data.json.)

Contact form: validates in the browser, then opens the email app (mailto).
To send without the email app, paste a Formspree endpoint into `FORM_ENDPOINT` in `script.js`.
