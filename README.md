# COSC3007 deep learning final test

Open the [visual guide](index.html) or [practice room](quiz.html) in a browser. For the personal ZIP, extract the whole folder first. Keep both pages and the references folder together. All lessons, interactive examples, original notebook code and exercises run offline.

## A study session

1. Search the sidebar or book index for a concept. Open a lesson, change a control and explain why the answer changes. Reset with the circular arrow. Collapse and reopen a lesson without losing its settings. On a desktop, the sidebar button or `[` key makes more room for the figure. Wide diagrams scroll on small screens.
2. Read the **Follow-up** question. Try it aloud before expanding the worked answer. The lesson search includes the worked explanations. Open **Book sections & sources** for the full reading.
3. In **Code reader**, switch between the related range and the whole notebook. Study notes identify assumptions and differences between sources. Expand **Suggested change · Python** for a proposed edit. The original cells are separately labeled and unchanged. Search includes the notes. The reader does not execute Python.
4. In **Practice**, try the checks, **Oral Q&A** and **Follow-ups**. Each chapter has all three. Show your reasoning in the optional working area, including units and references. Only the answer is checked automatically. Spoken prompts are self-assessed. **Needs work** adds a specific question to the review queue. Your two spoken questions per lesson have separate histories.
5. In a mock interview, select the pool and optionally mix in five follow-ups. The ten-question practice format runs for 10 minutes by default, with 15 minutes available for extra practice. Mark each spoken answer finished. Skipped questions receive zero. If the timer expires mid-answer, score only what you said. Compare with the model answers and give yourself up to 8 technical points and 2 clarity points per question.

Notes are temporary. No audio is recorded. Review marks, recent results and theme are local to this browser and file location when storage is available.

## Scope and sources

The guide covers all 20 chapters through 128 lessons, 128 interactive examples and links to 439 headings including summaries in [Deep Learning with Python, third edition](https://deeplearningwithpython.io/chapters/) by François Chollet and Matthew Watson. Practice includes 128 checks, 128 core oral questions and 128 follow-ups. The examples are original study material. Reported tutorial results are distinguished from illustrative numbers. Use the book for the authors’ full discussion, code listings and figures.

The [16 companion notebooks](https://github.com/fchollet/deep-learning-with-python-notebooks/tree/fbf7f1bf2041093c4081e72544ec5905ace9dc8f) supply 742 nonempty code cells, numbered from one including Markdown positions. The reader and source data include the MIT notice. Chapters 1, 6, 19 and 20 have no dedicated notebook. The book, GitHub, Colab and documentation links require network access.

The supplied assessment brief specifies a 10-minute, individual in-person interview in Weeks 12–13 with slides due on Canvas one day in advance. It covers technical correctness (80) and clarity (20). Show mathematical working, provide original written answers and cite external sources and tools, including calculators. The fixed question count, optional extended duration and per-question scores are practice settings.

Try [verifying backbone updates](index.html#tune), [padding and cropping the same box](index.html#letter), [comparing both detection grids](index.html#yolo), [checking the final weather label](index.html#window), [auditing CBOW pretraining](index.html#cbow) and [distinguishing probabilities from logits](index.html#shift).

## Build and verify

- Run `python3 build.py` with Python 3.10 or newer. Both public HTML pages are generated from the files in `src`. They show page references and local PDF setup help. No private material is required to build them.
- For the personal edition place the seven handouts in `references/08.pdf` through `references/14.pdf` and the brief in `references/exam.pdf`. Run `python3 build.py --zip` to create `COSC3007-study.zip` with direct PDF links. The folder and archive are ignored by Git. Keep the course files private.
- Run `python3 test_content.py` for independent arithmetic checks, syntax checks of suggested changes and archive verification when present. Rebuild the ZIP after a change if testing a personal edition.
- The optional `python3 check_reader.py` executes all 13 suggested edits and selected local notebook excerpts on small examples. It was tested with Python 3.12, TensorFlow CPU 2.22.1, Keras 3.16.0, KerasHub 0.34.1 and SentencePiece 0.2.3. The first run may fetch two ResNet configuration files. These packages are only needed to run this check.
- Run `python3 test_pages.py` with Playwright and Chrome or Chromium installed. It tests all lessons at 1280, 390 and 320 pixels, search, source links, original cell text, chart calculations, boundaries, all practice modes, review queues, timer and scoring. It does not train the notebook models.
