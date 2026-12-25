# COSC3007 deep learning final test

Open [the visual guide](index.html) or [the practice room](quiz.html) directly in a browser. If using the ZIP, extract it first. Keep both pages and the references folder together. No server, sign-in, Python or network connection is required for the activities.

## What to practise

1. Choose a chapter or search the book index. Move a control and explain why the result changes. Read the whole chapter in one scroll. Select a lesson heading to fold or reopen it, or use Collapse all and Expand all at the top. Sidebar links open the selected lesson and jump to it. Folding a lesson preserves its interactive settings while you stay in the chapter. The circular arrow resets a single example. Hover a chart line to read exact values. On a phone, wide diagrams scroll sideways. On a wide window each lesson shows its text beside its interactive figure. The button at the top left, or the `[` key, hides or shows the sidebar; when it is hidden, lesson pills under the chapter title take its place. The choice is remembered.
2. Open the code reader to connect a concept to its implementation. Where available, it opens on a related range of cells. Switch to the whole notebook to see setup and other examples. Python syntax highlighting works offline in both themes. You can search and copy the original code without executing it.
3. In Practice, run the chapter checks and try Oral Q&A without the guide. Checks show the answer and working. Mark oral prompts that need another pass. Both review queues remember the latest attempt when local storage is available.
4. Try a ten-question interview. The default gives you 10 minutes in total. The alternate allows 15. The clock runs across questions. Finish an answer to count it even if you spoke without typing. Notes are optional and disappear when you leave the session. At the end, compare each answer to the model response and assign up to 8 technical points and 2 clarity points. This is a practice adaptation of the rubric. No speech is recorded.

Review marks, recent results and theme are local to your browser and file location. Moving a file or blocking site storage may reset them.

## Scope and sources

The 128 lessons group 439 section headings, including chapter summaries, across all 20 chapters of [Deep Learning with Python, third edition](https://deeplearningwithpython.io/chapters/) by François Chollet and Matthew Watson. The book index links to the authors’ full sections. The worked examples and 256 practice prompts are original study material. Simulations use small illustrative inputs unless identified as a tutorial result. The guide condenses the reading and does not reproduce every paragraph or illustration.

The 16 third-edition [companion notebooks](https://github.com/fchollet/deep-learning-with-python-notebooks/tree/fbf7f1bf2041093c4081e72544ec5905ace9dc8f) supply 742 nonempty code cells, indexed by one-based notebook position including Markdown. Their MIT notice is included in the reader and source data. Chapters 1, 6, 19 and 20 have no matching notebook. The original book, GitHub and Colab links require internet access.

Local references include the seven supplied course handouts for chapters 8–14 and the [assessment PDF](references/exam.pdf). The PDF specifies a 10-minute, in-person interview in Weeks 12–13 and says slides are due on Canvas one day in advance. It also mentions written answers, showing mathematical working, and citing outside tools and materials. The exact January date, question count and potential 15-minute duration are unconfirmed in this document.

Useful places to revisit include [the chapter 8 trainability check](index.html#catruns), [the foreground IoU denominator](index.html#mask), [YOLO coordinate units](index.html#boxloss), [the tutorial GRU convention](index.html#gru) and [the discrepancy between the chapter 14 note and recorded output](index.html#textruns).

## Rebuild

Run `python3 build.py` with Python 3.10 or later to regenerate both pages from the source directory. The build checks the coverage of the heading index. Course PDFs are private local copies in the ignored references folder. They are included in the personal study ZIP and are unnecessary for rebuilding the activities.

Run `python3 test_pages.py` in an environment with Playwright and Chrome or Chromium for the offline browser checks. These cover all lesson controls at three widths, chapter checks, spoken prompts, review queues, search, the code reader, timer expiry and scoring. They do not train the notebook models.
