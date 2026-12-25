# COSC3007 final test · repair report

## Second review · 25 December 2026

**The most consequential discrepancy was in [image resizing](index.html#letter).** The [Chapter 12](https://deeplearningwithpython.io/chapters/chapter12_object-detection/) box coordinates assume centered padding. In KerasHub 0.34.1 the `resnet_50_imagenet` preset used in cell 23 applied a center crop. In an 800 × 400 test image this removed all pixels of a 100 × 100 object while its label remained. Explicitly enabling padding and disabling cropping in the [image converter](https://keras.io/keras_hub/api/models/resnet/resnet_image_converter/) preserved all 3,136 expected object pixels at 448 × 448. The corrected box starts at (28, 140) and measures 56 × 56. The guide lets you switch between the two transforms. The reader preserves cell 23 alongside the suggested edit.

| Recheck | Finding and repair |
|---|---|
| [Instruction tuning](index.html#instruct) | Cell 52 added a literal quote to the training prompt. Generation in cells 65–67 omitted it. The reader gives a matching template. The [Gemma 3 preprocessor](https://keras.io/keras_hub/api/models/gemma3/gemma3_causal_lm_preprocessor/) with paired text weighted the response and end token, with zero weight on prompt and padding targets. |
| [LoRA](index.html#lora) | [Chapter 16](https://deeplearningwithpython.io/chapters/chapter16_text-generation/) illustrates query and key. A one-block text-only Gemma 3 model with [KerasHub LoRA](https://keras.io/keras_hub/api/base_classes/backbone/#enablelora-method) at rank 8 exposed trainable adapters for query and value. The reader now shows how to inspect the actual trainable paths. |
| [Prompt interpolation](index.html#slerp) | The original cell 45 returned nonfinite values for identical directions. The reader explains zero norms, rounding, a linear fallback and why opposite directions require a path choice. |
| [Model choice](index.html#choose) and [evaluation](index.html#experiment) | Expanded the examples of heads, metrics, baselines and generative outputs. [Residual projections](index.html#residual) now include stride one and optional biases. The [encoder lesson](index.html#bert) identifies the position used in the example. |
| [Practice room](quiz.html) | A completion or skip click after expiry but before the timer refreshed could make an unseen prompt scoreable. Both actions now check the deadline first. Changing pools keeps the follow-up setting, and Practice returns home after scoring. |
| [Charts](index.html#sequence) | Corrected units and bar alignment, removed a minimum bar length that showed nonzero mass for masked tokens, and kept labels and tangents inside the plot at control extremes. |

### Independent checks

- Compared all 439 heading IDs across [20 book chapters](https://deeplearningwithpython.io/chapters/) and the positions and text of all 742 original code cells against the [pinned notebooks](https://github.com/fchollet/deep-learning-with-python-notebooks/tree/fbf7f1bf2041093c4081e72544ec5905ace9dc8f). Checked the eight supporting links and matched all eight private PDFs to the uploads byte for byte.
- [Runtime checks](check_reader.py) exercised all 13 suggested Python edits on small inputs with TensorFlow CPU 2.22.1, Keras 3.16.0 and KerasHub 0.34.1. A training step changed the unfrozen Xception kernel while 37 frozen tensors stayed unchanged. Corrected detection IoU was 0.6. The weather split ended at the last permitted label. Other checks covered fold statistics, CBOW file selection and training, validation isolation, token weights and reproducible noise. The evaluation-print check used a fixed model result.
- [Browser checks](test_pages.py) covered 128 labs, 384 prompts, source navigation, review state, timer boundaries and grading. A separate sweep checked 1,222 combinations of initial values, extremes and menu choices at each of 320, 741, 1,300 and 1,590 pixels. No remaining overflow or out-of-bounds plot elements were detected in those cases. [Content checks](test_content.py) recomputed all 63 numeric keys and verified the checklist and private archive.

These checks establish source coverage and exercise selected behavior. They do not certify every sentence or intermediate slider value. Full training runs and published accuracy measurements were outside this recheck. Preset behavior can change with library versions.

## Original recommendations

**All 128 recommendations in the original review have been addressed.** The [lesson checklist](lesson-audit.csv) preserves the original finding, records the resolution and gives a guide link, source locations and worked question for every lesson. It also lists the revised book and notebook destinations. The historical review below describes the starting version.

| Original category | Lessons | What changed |
|---|---:|---|
| Correct an error | 8 | Fixed the [affine](index.html#affine), [descent](index.html#descent), [ReLU](index.html#activation), [capacity](index.html#curves), [pooling](index.html#pipeline), [padding](index.html#letter) and [LoRA](index.html#lora) illustrations, plus the [Shakespeare output](index.html#shift). |
| Improve a link | 13 | Repaired reader ranges and book destinations. Where the notebook only supplies context, the reader explains what the code actually does and where to study the full method. |
| Flag a source issue | 15 | Added source-specific explanations to lessons and the reader. The 38 reader notes cover these and related issues. Suggested edits appear separately from the official code. |
| Add detail | 53 | Added searchable worked explanations, including gradients, data splits, output shapes, memory, losses, masking, training state, evaluation and deployment. |
| Practise as written | 39 | Kept the original checks and added worked transfer questions with a separate self-assessment history. |

All 128 lessons have a **Follow-up** in the [guide](index.html). The [practice room](quiz.html) also offers those questions independently or mixed into a mock. Show working in the optional text areas. The exam brief distinguishes course requirements from practice choices.

### High-priority verification

- In [YOLO](index.html#yolo), add B last. Check the footprint and center grids before and after collision. In [box loss](index.html#boxloss), choose **Decode offsets** to compare an image IoU of 0.6 with the mixed-unit result of zero.
- In [windowing](index.html#window), switch the cutoff and partition. The training example’s last target moves from 210,368 to 210,224 under strict isolation. The related [Keras API](https://keras.io/api/data_loading/timeseries/) indexes targets by window start.
- For [fine-tuning](index.html#tune), [CBOW](index.html#cbow) and [weather evaluation](index.html#forecast), open the reader and compare the suggested changes with original cells 64, 82–83 and 27 respectively. For [gradient ascent](index.html#ascent), the [Keras normalization default](https://keras.io/api/ops/nn/#normalize-function) is the last axis.
- The reader also flags the risk of overlapping train and validation examples when Chapter 16 cell 55 iterates over a reshuffling dataset. Its example fixes the split before reshuffling the training subset.

---

<details>
<summary>Original audit before repairs · b3cf28a · line numbers and behavior below refer to that revision</summary>

Reviewed 25 December 2026 at project revision `b3cf28a`. The scope is the [third edition](https://deeplearningwithpython.io/chapters/), the [official notebook revision](https://github.com/fchollet/deep-learning-with-python-notebooks/tree/fbf7f1bf2041093c4081e72544ec5905ace9dc8f), the seven supplied tutorial PDFs for Chapters 8–14 and all four pages of *About Final Test (40%)*. Page references below count PDF pages from one. Notebook positions include Markdown cells, as in the reader.

**Verdict.** The guide works well for revision and arithmetic practice. It is incomplete as a standalone replacement for the reading. The biggest risks are explaining the wrong YOLO targets, overlooking the timing of the weather labels, and copying a tutorial procedure without checking what the code actually trained. The project also has several misleading diagrams and source links. I would study the first five findings before relying on a mock score.

The [lesson checklist](lesson-audit.csv) gives a specific check or correction for each of the 128 lessons. Filter by **Correct** for a local error, **Link** for a source-location issue, **Source** for a caveat about the original example, **Expand** for further depth, or **Practice** for a useful test of an already taught idea. Each row has one main recommendation. These categories are editorial judgments. They do not measure a percentage of book content learned or predict the exam.

## What I verified

| Check | Result |
|---|---|
| Book structure | All 20 live chapter pages loaded. All 439 section IDs matched the stored lists in order, including summary sections. |
| Notebook fidelity | All 16 third-edition root notebooks matched. All 742 nonempty code cells matched exactly by position and text. The repository HEAD matched the README pin. Chapters 1, 6, 19 and 20 have no corresponding root notebook. |
| Guide and practice | 128 lessons, 128 oral prompts and 128 checks. Of the checks, 63 are numeric, 59 multiple choice and 6 ordering. Chapters 8–14 contribute 49 lessons and 29 numeric checks. |
| Correctness tests | Independently recomputed all 63 numeric keys with no mismatch. Rebuilt in a separate temporary directory and compared both HTML files byte for byte. Both matched. The existing Chrome tests passed at 1280, 390 and 320 px, including 128 checks and 128 oral reveals. |
| Source access | All 48 configured tutorial ranges fit their supplied PDFs. The clean checkout contains none of the 8 expected local PDF files. The supplied attachments were read separately. The personal ZIP mentioned in the README was unavailable for inspection. |

The [build](build.py) assigns successive headings to a lesson up to its numeric endpoint, falling back to the last heading for a repeated endpoint (lines 100–116). Its notebook assertion checks only whether **some** code occurs in a range (lines 117–120). The [browser tests](test_pages.py) submit the stored answers. These checks cannot establish that a lesson teaches a heading, that the selected code implements it, or that an answer is right. A simple example is the 14 JAX headings grouped into one lesson at [lessons.txt](src/lessons.txt) lines 60–62.

I reviewed the lesson content, associated exercises, simulation logic and source examples. I did not train models or reproduce performance measurements. The review gives priority to Chapters 8–14 because those are the course handouts supplied. The assessment does not restrict questions to that range.

## Five findings that change an exam answer

### 1. Chapter 12 leaves out half of the YOLO target construction

**Where** · [Lessons 234–239](src/lessons.txt), [grid demo 399–405](src/labs.js), [notebook cell 28](src/sources.json) at line 2708, tutorial pp. 7–13 and [book listing 12.7](https://deeplearningwithpython.io/chapters/chapter12_object-detection/#readying-the-coco-data-for-the-yolo-model).

The center assigns one **box**. The simplified detector first assigns the **class** to every grid cell intersected by a box. A second pass writes the center box, occupancy and center class. Later assignments can overwrite earlier ones. These are properties of this teaching implementation.

For the guide’s own box `(x,y,w,h) = (0.2,0.3,0.1,0.2)`, the class footprint runs from 1.2 to 1.8 across and 1.8 to 3.0 down in grid units. The right and bottom endpoints are exclusive. The center in grid units is `(1.5,2.4)`.

| Zero-based [row,column] | Class target for an isolated object of class k | Box target |
|---|---|---|
| [1,1] | k | [0,0,0,0,0] |
| [2,1] | k | [0.5,0.4,0.1,0.2,1] |
| All other cells | 0 | [0,0,0,0,0] |

**Answer to remember.** A cell with zero box occupancy can still have a foreground class. Its coordinate loss vanishes, its confidence is trained toward zero, and its class loss remains active. The guide’s arithmetic for the center is correct. Add a second grid for class targets and a collision example.

The guide correctly questions the IoU helper on pp. 15–16. For equal widths 0.2, equal heights and coincident vertical centers, moving the local horizontal offset by 0.3 in one cell shifts the global center by 0.05. The true IoU is `0.15/0.25 = 0.6`. Treating 0.3 as image distance gives zero. Convert both centers into the same units as the sizes before computing geometric IoU. The tutorial’s box head is linear, so its raw confidence is not constrained to [0,1].

### 2. Chapter 13 gets the delay right but leaves a split-boundary trap unexplained

**Where** · [Lessons 254–259](src/lessons.txt), [cell 17 at line 2852](src/sources.json), tutorial pp. 6–9, [book data preparation](https://deeplearningwithpython.io/chapters/chapter13_timeseries-forecasting/#preparing-the-data), [Keras window semantics](https://keras.io/api/data_loading/timeseries/) and [TensorFlow dataset implementation](https://github.com/keras-team/keras/blob/master/keras/src/utils/timeseries_dataset_utils.py).

A window starting at `s` ends at `s + 119 × 6 = s + 714`. Its target is `s + 858`. The displayed code cuts off the **inputs** at raw index `E` exclusive, while indexing a target array already shifted by 858. At unit window stride the last start is `E − 715`, so the last label is `E + 143`.

| Split | First raw index reserved for next period | Last input | Last label used by shown code |
|---|---:|---:|---:|
| Training | 210,225 | 210,224 | 210,368 |
| Validation | 315,337 | 315,336 | 315,480 |

That puts 144 target timestamps into each next raw period. This violates a strict split by raw time. It does **not** imply that identical target rows are scored twice or that any input sees its own future. For strict isolation use `s + 858 < E`, or split the raw series first and construct only valid input–target pairs inside each partition. Shuffling whole windows within a training partition is separate from scrambling timesteps.

A second issue is inherited from [official Chapter 13](https://github.com/fchollet/deep-learning-with-python-notebooks/blob/fbf7f1bf2041093c4081e72544ec5905ace9dc8f/chapter13_timeseries-forecasting.ipynb). Cell 27, [line 2882](src/sources.json), prints the evaluation expression as literal text because the f-string prefix is missing. The PDF p. 13 has the prefix. A copied cell needs an actual call to `model.evaluate(test_dataset)` to obtain the MAE.

### 3. Chapter 14 needs a warning about the CBOW objective and data split

**Where** · [Lessons 286–296](src/lessons.txt), [cells 45, 68, 77, 82–83](src/sources.json) at lines 3132, 3222, 3257, 3277 and 3282, tutorial pp. 13, 21–29 and [book listings 14.27–29](https://deeplearningwithpython.io/chapters/chapter14_text-classification/#pretraining-a-word-embedding).

- **Output and loss.** The target is one missing word ID. The supplied CBOW code combines independent sigmoid outputs with sparse categorical cross-entropy. A sigmoid vector need not sum to one. For a defensible implementation use a vocabulary softmax with the default loss, or linear logits with `from_logits=True`. The downstream binary sentiment sigmoid is appropriate. This is an upstream modeling inconsistency, not a transcription error. See [Keras losses](https://keras.io/api/losses/probabilistic_losses/#sparsecategoricalcrossentropy-class).
- **Validation exposure.** The supervised split copies 20% of labeled training files into validation. CBOW then reads the original training tree, including those reviews without their sentiment labels. The validation text influences the embedding. The code does not read the test directory for CBOW. To evaluate a strictly unseen validation corpus, pretrain on the supervised training subset plus the unlabeled subset only, or disclose this protocol.
- **Dataset counts.** The book describes another 25,000 unlabeled reviews. [Stanford’s dataset description](https://ai.stanford.edu/~amaas/data/sentiment/) gives 50,000 additional unlabeled reviews. Combined with 25,000 labeled training reviews, this matches the 75,000 files on p. 27. Supervised train, validation and test counts are 20,000, 5,000 and 25,000.
- **Confounded comparison.** The one-hot code converts padding ID 0 into a real one-hot vector. The embedding path enables `mask_zero=True`. The handout also rebatches the one-hot run to 8. A dense one-hot sample is 72 MB in float32, and constructing a 30,000-square identity matrix would require another 3.6 GB if fully materialized. The exact peak depends on execution. The observed accuracy difference cannot isolate the effect of embedding alone.

### 4. Chapter 8 requires two different explanations of the training runs

**Where** · [Lessons 155–166](src/lessons.txt), [cells 57–65](src/sources.json) at lines 2116–2151, tutorial pp. 13–24 and the [book’s fine-tuning section](https://deeplearningwithpython.io/chapters/chapter08_image-classification/#fine-tuning-a-pretrained-model).

The guide already warns about the missing unfreeze on p. 24. **The official notebook has the same omission.** Cell 58 briefly unfreezes to count weights, 59 freezes again, and 64 recompiles at a lower learning rate. The online chapter explicitly re-enables the base and freezes the earlier layers. The displayed notebook sequence leaves the base frozen. To demonstrate fine-tuning, select the upper layers, keep batch normalization stable, recompile and verify that an intended backbone weight actually changes.

The change from 78.7% to 86.9% is 8.2 percentage points using the printed values. Along with augmentation, the tutorial adds 0.25 dropout and increases the budget from 50 to 100 epochs. It cannot identify the separate effect of augmentation. The tutorial’s results are legitimate readings of that run. For example, the [book’s augmentation run](https://deeplearningwithpython.io/chapters/chapter08_image-classification/#using-data-augmentation) reports 83.9%. Preserve both source labels.

### 5. Chapter 15 confuses probabilities with logits

**Where** · [Lesson 300](src/lessons.txt), [Chapter 15 cells 15 and 19](src/sources.json) at lines 3395 and 3410, [book Shakespeare model](https://deeplearningwithpython.io/chapters/chapter15_language-models-and-the-transformer/#training-a-shakespeare-language-model).

The training tensor shape `(B,T,V)` is right. Its final axis contains **probabilities** in the shown model because the Dense layer includes softmax. Logits are the scores before softmax. The generation model produces one distribution per example and returns state separately. The Chapter 16 mini-GPT uses a tied linear projection with a logits-aware loss. A learner should be able to distinguish these two valid designs and avoid a second softmax.

## Local errors in the interactive examples

These are reproducible in [src/labs.js](src/labs.js). The highest priority is the Chapter 5 plot, since the exercise asks the student to diagnose the curve.

| Chapter and lines | How to reproduce | Correction |
|---|---|---|
| 5 · 267–269 | Choose **Too small**, epoch 20. Training loss is 0.586 and validation loss is 5.126. Nine validation points exceed the fixed upper bound 1.4. The high-capacity example has a much smaller gap. | Use a high, close pair of curves for the intended underfitting example. Derive the vertical extent from both series. Compare the [book’s capacity experiment](https://deeplearningwithpython.io/chapters/chapter05_fundamentals-of-ml/#increasing-model-capacity). |
| 8 · 317–321 | Choose stage 10. The readout keeps two singleton spatial axes and calls it a tutorial shape trace. | Show `(B,7,7,512) → (B,512) → (B,1)`. Singleton axes require `keepdims=True`. See tutorial p. 10 and [Keras global pooling](https://keras.io/api/layers/pooling_layers/global_average_pooling2d/). |
| 2 · 202–210 | Set η to 0.75. The note says the distance is multiplied by −0.5. | Signed displacement changes sign, while distance halves. Use `abs(1−2η)` for distance. |
| 2 · 619–629 | Set either rotation or shift to zero. The endpoints coincide but the closing clause still says the order matters. | Qualify the general claim and say the operations commute for these settings. |
| 4 · 645–653 | Set ReLU input to zero. The text identifies the kink, yet the chart draws a horizontal tangent and the final sentence assigns zero to all nonpositive inputs. | Hide the tangent at zero. Label any selected subgradient separately. |
| 12 · 395–397 | Use a square or landscape image. The diagram still labels both sides “Pad”. | Show no pad labels on a square. Show top and bottom padding on landscape input. The numeric normalization is correct. |
| 16 · 521–525 | Use width 2,048 and rank 1. The figure claims exact scale, but the adapter thickness has a minimum of three pixels. | Label the dimensions schematic. The trainable parameter count is correct. |

## Source links and offline access

The two most misleading readers open successfully. They show the wrong code. Test for the expected operation as well as a nonempty range. Cell ranges are configured in [build.py](build.py) lines 72–88. Original code should stay intact, with corrections placed in reader notes.

| Lesson | Current destination | Better destination or label |
|---|---|---|
| 9 · Batch normalization and separable convolution | Both open just cell **14**, a Kaggle login. | **18** contains both operations, matching tutorial p. 6. Compare [source lines 2202 and 2222](src/sources.json). |
| 13 · GRU | **31–34** contain only SimpleRNN. The current test even expects four cells. | **39** shows stacked GRUs. Use pp. 23–24 for equations. Replace the count-only check with an assertion for `layers.GRU`. |
| 11 · Segment Anything | **25–42** extends past the 41-cell notebook. | End at **41**. The real cells are all available. |
| 2 · Momentum | **104–105** show manual SGD and SGD without momentum. | Label this a baseline and explicitly compare the velocity update. |
| 12 · Ranked matching | **35–36** plot predictions with and without a cutoff. | Use pp. 19–20 for matching. Distinguish score filtering, evaluation matching and optional suppression. |
| 14 · TF-IDF | **49–62** use multi-hot encoding. | Page 14 mentions TF-IDF. Label the lab an extra calculation. The 89.79% bigram score came from binary features. |
| 16 · Retrieval | **77–79** are image prompting. | Identify these as the multimodal part of a combined lesson. Direct retrieval readers to the [RAG section](https://deeplearningwithpython.io/chapters/chapter16_text-generation/#retrieval-augmented-generation-rag). |
| 18 · Ensemble | **15–18** select tuning finalists. | Point to the [web blending example](https://deeplearningwithpython.io/chapters/chapter18_best-practices-for-the-real-world/#model-ensembling) for the combination step. |

The endpoint rule also gives the multi-head attention lesson only the heading on positions, and the instruction-loss lesson only the LoRA heading. The Chapter 8 results, Chapter 10 Grad-CAM arithmetic and Chapter 14 results lessons each link only to a summary. Make the relevant section IDs explicit for those lessons. Chapter 16 cell 75, a false-premise probe, is available in the full reader but outside every related range.

The [PDF link helper](src/shared.js) at lines 9 and 38 expects `references/08.pdf` through `references/14.pdf` and `references/exam.pdf`. The folder is [ignored](.gitignore). The [README](README.md) explains this packaging choice. For a clean checkout, show how to install private references locally or hide unavailable links. Check for the eight files when packaging the personal ZIP. The HTML activities run without them.

## What to revisit in the seven handouts

These are useful oral follow-ups. The core ideas are often in the guide, while the exact run, derivation or challenge question needs a second pass.

| Chapter and PDF pages | What the guide already supports | Work through this detail |
|---|---|---|
| [8 · Image classification](https://deeplearningwithpython.io/chapters/chapter08_image-classification/) pp. 2–10, 13–24 | Parameter counts, receptive fields, augmentation and transfer | With pooling the MNIST final map is 3×3×256. Without it the map is 22×22×256. Both models have 372,234 parameters because global pooling keeps the classifier width fixed. For cats and dogs, state the balanced 2,000 / 1,000 / 2,000 split and distinguish the 1,569,089-parameter scratch model from Xception. |
| [9 · Architecture](https://deeplearningwithpython.io/chapters/chapter09_convnet-architecture-patterns/) pp. 2–8 | Residual paths, BN state, separable parameter cost, stage sizes and the 88.05% run | For a channel-only change use a stride-one projection. Explain the BN → ReLU ordering, the assumption behind factoring spatial and cross-channel correlations, and why fewer operations can still run slowly. The tutorial uses a best-validation-loss checkpoint for its test evaluation. Cell 19 only fits. |
| [10 · Interpretation](https://deeplearningwithpython.io/chapters/chapter10_interpreting-what-convnets-learn/) pp. 3–6, 14–21 | Distinguishes an activation, an optimized input and class-specific evidence | The first cat activation is (1,178,178,32). The filter example crops two edge pixels and optimizes the input. The elephant example differentiates softmax output 386 with respect to the last maps. Averaging weighted channels instead of summing multiplies by 1/C, which cancels during nonzero max normalization. Separate 1,569,089 trained model parameters from 3,138,180 optimizer parameters in the reloaded summary. |
| [11 · Segmentation](https://deeplearningwithpython.io/chapters/chapter11_image-segmentation/#types-of-image-segmentation) pp. 2–8, 11–20 | Trimap conversion, foreground IoU, decoder shape, SAM prompts | Add **panoptic segmentation**, which assigns classes across the scene and instance IDs to individual objects. Explain sparse targets (B,200,200,1) versus dense outputs (B,200,200,3). Batch size is 16 on p. 8 versus 64 in cell 20. Trace a 1024-square SAM input to (1,4,256,256) candidate masks, resizing and thresholding at zero. |
| [12 · Detection](https://deeplearningwithpython.io/chapters/chapter12_object-detection/) pp. 7–21 | Coordinates, loss components, one-to-one matching and feature pyramids | Draw both target tensors as above. After 6×6×512, flatten to 18,432, project to 2,048, apply dropout 0.5 and project to 3,456. Softmax covers the 91 class slots only. For RetinaNet use relative xywh and read the valid count from num_detections before interpreting 100 padded slots. |
| [13 · Forecasting](https://deeplearningwithpython.io/chapters/chapter13_timeseries-forecasting/) pp. 6–13, 19–30 | Window alignment, recurrence, gate behavior, parameter counts and bidirectionality | Add **event detection** for known events in a stream. Trace input dropout, recurrent dropout and a separate output dropout layer. Explain why a mask is reused across time. The PDF reports test MAE 2.62°C for persistence, 2.55°C for simple LSTM and 2.50°C for dropout LSTM. The corresponding book dropout run is 2.45°C. Compare within a source. |
| [14 · Text classification](https://deeplearningwithpython.io/chapters/chapter14_text-classification/) pp. 3–11, 13–29 | Pair merges, set versus sequence representations, embedding transfer and actual IMDb results | The hand-built dictionary uses unknown ID 0. The integer vectorizer uses padding 0 and unknown 1. Explain the sample lengths of 63 characters, 13 word tokens and 16 subwords. Unigram and bigram vocabularies have different caps of 20k and 30k. The one-hot evaluation prints 78.26% despite p. 21’s approximate 87% note. |

**Two calculations worth rehearsing.** With 14 features and 16 hidden units, an LSTM has `4 × 16 × (14 + 16 + 1) = 1,984` parameters. A [reset-after GRU](https://keras.io/api/layers/recurrent_layers/gru/) with two bias rows has `3 × 16 × (14 + 16 + 2) = 1,536`. The handout’s update gate retains the old state as z approaches one. For the Chapter 14 bidirectional model, the one-hot version has `2 × 4 × 64 × (30,000 + 64 + 1) + 129 = 15,393,409` trainable parameters. The embedding version has `30,000 × 64 + 2 × 4 × 64 × (64 + 64 + 1) + 129 = 1,986,177`. Both match the handout.

## Remaining chapters

| Chapter | Main material to supplement or qualify |
|---|---|
| [1](https://deeplearningwithpython.io/chapters/chapter01_what-is-deep-learning/) | Give a concrete historical example of symbolic AI, an AI winter and an achievement outside language generation. The guide stresses evaluating evidence. |
| [2](https://deeplearningwithpython.io/chapters/chapter02_mathematical-building-blocks/) | Derive gradients on an actual branched graph and follow one complete batch through the handwritten Dense and Sequential classes. |
| [3](https://deeplearningwithpython.io/chapters/chapter03_introduction-to-ml-frameworks/) | Trace identical linear updates in all three frameworks. Explain object mutation, tracing, random keys, auxiliary outputs and recompilation. |
| [4](https://deeplearningwithpython.io/chapters/chapter04_classification-and-regression/) | Explain the narrow Reuters bottleneck and how to select a housing epoch across folds. The guide’s fold-local preprocessing is stronger than cell 77, which standardizes before the folds are cut. The test data remain separate. |
| [5](https://deeplearningwithpython.io/chapters/chapter05_fundamentals-of-ml/) | Revisit noise features versus zero padding, shuffled labels and size-controlled loss curves. Explain why training fit can coexist with chance validation. |
| [6](https://deeplearningwithpython.io/chapters/chapter06_universal-workflow-of-ml/) | Recover the task, head, loss and metric combinations in Table 6.1, including ROC AUC and top-k. Review annotation tradeoffs, concept drift and SavedModel versus ONNX deployment. |
| [7](https://deeplearningwithpython.io/chapters/chapter07_deep-dive-keras/) | Walk through a custom metric reset, sample weights and regularization. Trace a backend-specific train_step including JAX optimizer and metric state. |
| [15](https://deeplearningwithpython.io/chapters/chapter15_language-models-and-the-transformer/) | Trace recurrent state at generation, learned versus sinusoidal positions, layer normalization, decoder cross-attention and first-token RoBERTa classification. |
| [16](https://deeplearningwithpython.io/chapters/chapter16_text-generation/) | Compare compiled decoding, top-p sampling, the actual sample weights for tuning, and how a model responds to a false premise. Distinguish chatbot inference from training with preferences. |
| [17](https://deeplearningwithpython.io/chapters/chapter17_image-generation/) | Work through VAE loss reductions, noise conditioning, moving-average weights and denormalization. The guide recommends fixing initial noise. Cells 43 and 46 draw new noise on each prompt interpolation, confounding a comparison. |
| [18](https://deeplearningwithpython.io/chapters/chapter18_best-practices-for-the-real-world/) | Review web-only distribution and precision recipes. Derive a quantized matrix product using both activation and weight scales. The guide’s scale and the notebook’s multiplier are reciprocal conventions. |
| [19](https://deeplearningwithpython.io/chapters/chapter19_future_of_ai/) | Compare the two abstraction frameworks and the search versus learning table. Give an example of adaptation at test time and explain the benchmark’s limits. |
| [20](https://deeplearningwithpython.io/chapters/chapter20_conclusion/) | Reconstruct the input/output-to-architecture table, including generative outputs. The web chapter has model templates even though no dedicated notebook exists. |

## Assessment alignment

The supplied *About Final Test (40%)* p. 1 confirms a **10-minute individual in-person interview in Weeks 12–13**, primarily based on the book, with **slides due on Canvas one day ahead**. Pages 3–4 assign 80 technical points and 20 clarity points. The [practice code](src/quiz.js) preserves the ratio. Ten questions, the 15-minute option, per-question scoring and the January dates mentioned in [the modal](src/shared.js) are unconfirmed by the supplied brief. Do not infer a fixed number of exam questions, dates or chapter weighting from the simulator.

Page 2 also mentions written work, originality, calculators, showing the process and citing external sources and tools. The guide mentions most of this. Numeric checks grade only a number, and mock notes are optional and temporary. A high quiz score alone gives little evidence about the quality of the reasoning. For each numeric drill, state the formula, substitute the numbers, attach units or tensor axes, and explain what would change under a different assumption. For each design answer, compare one alternative against the data, cost and evaluation criterion, then give a plain-language version.

**Suggested repair order.** Correct the shape, curve and output descriptions. Add the two-grid YOLO exercise and the timing calculation. Put short source caveats beside the original notebook cells. Fix the reader ranges, check the packaged PDFs and add tests for lesson-specific code, actual numerical outputs and plot bounds. Keep the exact upstream cells available for comparison.

</details>
