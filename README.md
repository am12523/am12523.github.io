# am12523.github.io

My portfolio: **[am12523.github.io](https://am12523.github.io)**

It's set up like a test, except you're the one taking it. Each of the 17 projects asks a question first, then lets you try the work on the page. Your answers go on an answer sheet that doubles as the menu.

Plain HTML, CSS and JavaScript, with no framework and no build step. Demos load as you scroll to them.

## What runs in the demos

| Demo | What's behind it |
|---|---|
| HeadlineIQ | The project's TF-IDF model, cut from 67,000 terms to 12,000 so it fits in a page. 60.2% on validation pairs, against 60.7% for the full one |
| OfficeSpeak | Calls the live app. Scores are computed in the page with the app's own code |
| Vintage store | The whole database, in SQLite compiled to WebAssembly |
| Gift Concierge | The app's own TypeScript, bundled |
| Bank transactions | Eight k-means runs on the full file, one for each combination of fixes |
| 911 calls | Totals from the model's scores at 53 settings. No call records, because the competition rules don't allow it |
| Peer groups, FIFA, loans, RateMyProfessors | Fitted numbers from each repo |
| Empire Sports Exchange | Small models with made-up prices. The real code is private |

## Files

| | |
|---|---|
| `index.html` | All the text |
| `main.js` | Answer sheet, scoring, name grid, skills table |
| `demos/` | One file per demo |
| `data/` | What the demos read, written by `tools/build_data.py` |
| `tools/sync.sh` | Copies shared code over from the project repos |
| `Huffman_Encoder/`, `Racing_Car_Game/`, `EY_Internship_Bank_Transactions_Dataset/` | Full demo pages that those repos link to |

To run it: `python3 -m http.server`, then open localhost:8000.

Headline data: [Upworthy Research Archive](https://osf.io/jd64p/), CC BY 4.0. Font: Libre Franklin and Gochi Hand, both under the SIL Open Font License.
