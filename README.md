# Our Little Love Story: seller guide
**Just Give May Studio.** Plain HTML, CSS and JavaScript. No build step and no libraries.

## Files

| File | Purpose | Put online for the recipient? |
|---|---|---|
| `index.html` | Gift page | Yes |
| `style.css` | Gift design | Yes |
| `script.js` | Gift features | Yes |
| `config.js` | **The customer's content (the only file that changes)** | Yes |
| `photos/`, song | Only if `config.js` refers to them by file name | Yes |
| `customize.html`, `customize.css`, `customize.js` | Form that creates `config.js` | No |
| `README.md`, `ORDER-FORM.md` | Your documents | No |
| `CUSTOMER-GUIDE.md` | Instructions for do-it-yourself buyers | No |

## Run it
Double-click `index.html` (the gift) or `customize.html` (the form).

Or start a local server inside the folder, then open <http://localhost:8000/customize.html>:
`python3 -m http.server 8000` (Windows: `py -m http.server 8000`).

## Make a personalized copy for each customer

Keep this folder as your untouched **master**. Organize orders like this:

```
studio/
├── master/                       this folder
└── orders/
    └── 0001/
        ├── received/             what the customer sent
        ├── config.js             your saved settings, for later edits
        └── publish/              only what goes online
            ├── index.html
            ├── style.css
            ├── script.js
            ├── config.js
            └── our-song.mp3      if ordered
```

1. **Collect.** Send `ORDER-FORM.md` (paste it into a document or online form). Receive answers, six photos and any song.
2. **Fill in.** Open the master's `customize.html`. Refresh first, so no earlier customer's text remains. Enter everything and upload the photos.
3. **Preview.** Press **Preview gift** and go through every section. A song only plays in the preview if a copy of it is in the same folder; test it in step 6 instead.
4. **Download.** Press **Download config.js**. Save it in `orders/0001/`.
5. **Copy.** Create `publish/`. Copy `index.html`, `style.css`, `script.js` from the master, add this customer's `config.js` (replace, never mix up), and add the song with exactly the same file name.
6. **Make it private from search.** In `publish/index.html`, add inside `<head>`:
   `<meta name="robots" content="noindex">`
   Then double-click `publish/index.html` and check names, photos, text and music.
7. **Publish** the `publish/` folder as its own new site (see below). Use a name that does not reveal the couple, e.g. `gift-7qk2m9`.
8. **Proof.** Test the link in a private window and on a phone. Send it to the buyer (not the recipient, so the surprise is kept) for approval.
9. **Revise.** Open `customize.html`, use **Load its config.js**, choose the saved file, edit, download, replace both copies and publish again.

The customizer keeps nothing after the page is closed. Your downloaded `config.js` is the saved order.

### If you edit `config.js` by hand
Change only text inside quotes. A missing quote or comma shows "This surprise is not ready yet". The form can reload files it created, and the original file, as long as no comments or trailing commas were added inside the `{ }` block.

## Two ways to sell

**Done for you (recommended to start).** The customer fills in the order form; you create and host the gift and send a link. Customers need no technical skill.

**Do it yourself.** You sell a zip of the master folder without `README.md` and `ORDER-FORM.md`. The buyer follows `CUSTOMER-GUIDE.md`, preferably on a computer. Their copy of the code can be duplicated, so state your license terms (for example: one personal gift, no resale or redistribution).

## Publishing and hosting limits

Terms and prices change. Read the current ones before taking orders.

- **GitHub Pages** is fine for trying things out, but GitHub says it is not intended or allowed to be used as a free host to run an online business. Do not host paid customer orders there.
  ([limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits))
- **Netlify Free** gives 300 credits a month as a hard limit. A production deploy costs 15 credits (about 20 deploys if nothing else is used), and bandwidth and requests also use credits. When they run out, **all projects in the account are paused**, including earlier customers' gifts.
  ([credits](https://docs.netlify.com/manage/accounts-and-billing/billing/billing-for-credit-based-plans/how-credits-work/))
  For paid orders, budget for a paid plan or another host whose terms allow your business.

**Publish one gift with Netlify Drop:** open <https://app.netlify.com/drop>, log in, drag in the order's `publish/` folder, then check the project's visibility and open its link. For a revision, upload to the same project so the link stays the same.

## Before you take money
- **Privacy:** a gift link is not password protected by this website. Anyone with it can see the photos and read the letter and hidden message. `noindex` only asks search engines not to list it. Tell customers this.
- **Your policy:** state price, delivery time, number of revisions, refund terms, how long the link stays online and when you delete customer files. Check which consumer, privacy and business registration rules apply where you sell.
- **Rights:** only use photos and music the customer may publish. Commercial songs usually need permission.
- **Demo:** show only invented names and photos you own.
- **Fonts:** loaded from Google Fonts, so visitors' browsers contact Google. Offline or for unsupported letters (such as Korean), device fonts are used.
- **Photos:** uploads are resized to at most 1200 px and stored inside `config.js`. If the file is very large or slow on a phone, use smaller photos.

## Changing the design or page text
Headings, button labels and link-preview text are in `index.html` (the reveal button labels are also in `script.js`). Colors and fonts are at the top of `style.css`.
