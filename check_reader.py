"""Optional integration check for the trusted reader snippets, using small CPU examples.

Run explicitly with the TensorFlow backend. KerasHub may fetch ResNet configuration
files on the first run. No pretrained weights or training datasets are needed.
"""
import io
import json
import linecache
import os
from contextlib import redirect_stdout
from pathlib import Path
from tempfile import TemporaryDirectory
from types import SimpleNamespace

os.environ["KERAS_BACKEND"] = "tensorflow"
os.environ["CUDA_VISIBLE_DEVICES"] = ""
os.environ.setdefault("TF_NUM_INTRAOP_THREADS", "2")
os.environ.setdefault("TF_NUM_INTEROP_THREADS", "1")

import keras
import keras_hub
import numpy as np
import sentencepiece
import tensorflow as tf
from keras import layers, ops, random

src = Path(__file__).resolve().parent / "src"
chapters = json.loads((src/"sources.json").read_text(encoding="utf8"))["chapters"]
notes = json.loads((src/"reader.json").read_text(encoding="utf8"))
examples = {(int(n), int(i)): entry[1] for n, cells in notes.items()
            for i, entry in cells.items() if len(entry) > 1}
checked = set()


def cell(n, i):
    return next(code for pos, _, code in chapters[n-1]["cells"] if pos == i)


def run(n, i, env, prefix="", suffix=""):
    # Execute the displayed edit in a separate notebook namespace for each example.
    code = "\n".join((prefix, examples[n, i], suffix))
    # AutoGraph needs the source for functions passed to Dataset.map.
    name = f"<reader {n}.{i}>"
    linecache.cache[name] = (len(code), None, code.splitlines(True), name)
    exec(compile(code, name, "exec"), env)
    checked.add((n, i))


def check_training():
    env = {}
    run(4, 77, env)
    _, held = env["scale_fold"](np.array([[0, 0], [2, 0]]), np.array([[3, 1]]))
    np.testing.assert_allclose(held, [[2, 1]])

    base = keras_hub.models.XceptionBackbone(
        stackwise_conv_filters=[[8, 16], [16, 32], [32, 48]],
        stackwise_pooling=[True, True, False], image_shape=(32, 32, 3),
    )
    base.trainable = False
    model = keras.Sequential([base, layers.GlobalAveragePooling2D(), layers.Dense(1, activation="sigmoid")])
    env = dict(keras=keras, layers=layers, conv_base=base)
    run(8, 64, env)
    frozen = [(w, w.numpy().copy()) for w in base.non_trainable_weights]
    model.compile(optimizer=keras.optimizers.Adam(1e-5), loss="binary_crossentropy")
    model.train_on_batch(np.random.rand(5, 32, 32, 3), np.array([1, 0, 0, 1, 0]))
    assert np.any(env["before"] != env["probe"].numpy())
    assert frozen and all(np.array_equal(w.numpy(), value) for w, value in frozen)


def check_boxes():
    env = dict(keras_hub=keras_hub, image_size=448)
    run(12, 23, env)
    converter = env["preprocessor"]
    for w, h, expected in [(800, 400, [28, 140, 84, 196]), (400, 800, [140, 28, 196, 84]),
                           (800, 800, [28, 28, 84, 84])]:
        image = np.zeros((h, w, 3), np.uint8)
        image[50:150, 50:150] = 255
        batch = tf.data.Dataset.from_tensors(image).map(converter)
        for result in (converter(image), next(iter(batch))):
            ys, xs = np.where(ops.convert_to_numpy(result)[..., 0] > 0)
            assert [xs.min(), ys.min(), xs.max()+1, ys.max()+1] == expected

    env.update(grid_size=6, true=tf.constant([[[[.2, .3, .2, .2, 1.]]]]),
               pred=tf.constant([[[[.5, .3, .2, .2, .6]]]]))
    run(12, 33, env, prefix=cell(12, 32))
    np.testing.assert_allclose(env["iou"], [[[.6]]], atol=1e-6)


def check_weather():
    env = dict(keras=keras, raw_data=np.arange(4000), temperature=np.arange(4000),
               num_train_samples=2000, num_val_samples=1000)
    exec(cell(13, 17), env)
    # Under the original cutoff the last label falls 144 steps into validation.
    assert max(y.numpy().max() for _, y in env["train_dataset"]) == 2143
    run(13, 17, env)
    for name, lo, hi in [("train", 0, 2000), ("val", 2000, 3000), ("test", 3000, 4000)]:
        xs, ys = zip(*env[name + "_dataset"].as_numpy_iterator())
        x, y = np.concatenate(xs), np.concatenate(ys)
        np.testing.assert_array_equal(np.sort(y), np.arange(lo + 858, hi))
        np.testing.assert_array_equal(x[:, -1], y - 144)
    env["model"] = SimpleNamespace(evaluate=lambda dataset: [0., 2.55])
    with redirect_stdout(io.StringIO()) as output:
        run(13, 27, env)
    assert output.getvalue().strip() == "Test MAE: 2.55"


def check_cbow(folder):
    train = folder/"imdb_train"
    text = "one two three four five six seven eight nine ten"
    # Three allowed files at two windows each. A fourth file must be excluded.
    for path in (train/"neg", train/"pos", folder/"train"/"unsup", folder/"train"/"pos"):
        path.mkdir(parents=True)
        (path/"text.txt").write_text(text)
    vectorizer = layers.TextVectorization(max_tokens=30, output_mode="int", output_sequence_length=600)
    vectorizer.adapt([text])
    env = dict(keras=keras, layers=layers, text_vectorization=vectorizer, max_tokens=30,
               train_dir=train, imdb_extract_dir=folder)
    exec(cell(14, 81), env)
    code = cell(14, 82)
    run(14, 82, env, code[:code.index("dataset = keras.utils")],
        code[code.index("dataset = dataset.map(tokenize_no_padding"):])
    x, y = next(iter(env["dataset"].batch(64)))
    assert x.shape == (6, 8) and y.shape == (6,)
    code = cell(14, 83)
    run(14, 83, env, code[:code.index("outputs =")], code[code.index("cbow_model ="):])
    model = env["cbow_model"]
    np.testing.assert_allclose(ops.sum(model(x), axis=-1), np.ones(6), atol=1e-6)
    assert np.isfinite(model.train_on_batch(x, y)).all()


def check_generation():
    env = dict(tf=tf, ops=ops, data={"prompts": np.arange(550), "responses": np.arange(550)})
    run(16, 52, env)
    assert env["PROMPT_TEMPLATE"].format("test") == "[instruction]\ntest[end]\n[response]\n"
    run(16, 55, env)

    def ids(split):
        return np.concatenate([row["prompts"] for row in env[split].as_numpy_iterator()])

    held = ids("val_ds")
    assert len(held) == 200 and set(held).isdisjoint(ids("train_ds"))
    np.testing.assert_array_equal(held, ids("val_ds"))

    proto = io.BytesIO()
    sentencepiece.SentencePieceTrainer.train(
        sentence_iterator=iter(["winter cold summer hot"]), model_writer=proto,
        vocab_size=8, model_type="WORD", pad_id=0, bos_id=1, eos_id=2, unk_id=3,
        bos_piece="<bos>", eos_piece="<eos>", minloglevel=2,
    )
    tokenizer = keras_hub.models.Gemma3Tokenizer(proto.getvalue(), has_vision_tokens=False)
    processor = keras_hub.models.Gemma3CausalLMPreprocessor(tokenizer=tokenizer, sequence_length=6)
    _, y, weights = processor({"prompts": tf.constant(["winter"]), "responses": tf.constant(["cold"])})
    env.update(y=y, sample_weight=weights)
    with redirect_stdout(io.StringIO()):
        run(16, 59, env)
    np.testing.assert_array_equal(env["weights"], [0, 1, 1, 0, 0, 0])
    assert env["ids"][2] == tokenizer.end_token_id

    backbone = keras_hub.models.Gemma3Backbone(
        vocabulary_size=64, image_size=32, num_layers=1, num_query_heads=2,
        num_key_value_heads=1, hidden_dim=32, intermediate_dim=64, head_dim=16,
    )
    env["gemma_lm"] = SimpleNamespace(backbone=backbone)
    with redirect_stdout(io.StringIO()) as paths:
        run(16, 62, env, prefix=cell(16, 62))
    assert "/query/" in paths.getvalue() and "/value/" in paths.getvalue() and "/key/" not in paths.getvalue()
    env.update(height=128, width=128, random=random)
    run(17, 43, env)
    first = env["latents"]
    run(17, 43, env)
    np.testing.assert_array_equal(env["latents"], first)


if __name__ == "__main__":
    print("Keras", keras.__version__, "KerasHub", keras_hub.__version__, "TensorFlow", tf.__version__)
    keras.utils.set_random_seed(36)
    check_training()
    check_boxes()
    check_weather()
    with TemporaryDirectory() as folder:
        check_cbow(Path(folder))
    check_generation()
    assert checked == examples.keys(), examples.keys() - checked
    print(f"All {len(checked)} reader edits passed on small inputs.")
