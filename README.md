# girih-jmm-2027

Slides for the talk by Rebin Muhammad and Alexandra Veremeychik at the SIGMAA Special Session on Mathematics and the Arts, Joint Mathematics Meetings 2027.

- `index.html`: the slides. One file, works without internet. Download it and open it in a browser.
- `girih-jmm-2027-slides.pdf`: backup copy, one page per slide, each slide in its final state.

## Keys

| Key | Action |
|---|---|
| Right arrow, space, click | next step |
| Left arrow | back |
| F | full screen |
| N | speaker notes in a second window, with a clock |
| 18 then Enter | go to slide 18 |
| Home, End | first, last slide |

## Changing the slides

The text and the speaker notes are in `src/slides.html`, the pictures in `src/figures.js`, the look in `src/deck.css`. Then run

```
pip install qrcode
python build.py
node tools/shoot.js girih-jmm-2027-slides.pdf    # needs Playwright
```

`tools/make_data.py` recomputes the rings, the fillings and the patterns (needs g++).

The fonts are EB Garamond and Alegreya Sans, both under the SIL Open Font License (see `src/fonts`).
