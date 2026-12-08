"""Portable inference for the numeric model export format."""
import math


def dot(weights, features):
    return sum(weight * value for weight, value in zip(weights, features, strict=True))


def tree_value(tree, features):
    node = 0
    while tree["children_left"][node] != -1:
        branch = "children_left" if features[tree["feature"][node]] <= tree["threshold"][node] else "children_right"
        node = tree[branch][node]
    return tree["value"][node][0][0]


def predict(algorithm, model, inputs):
    if len(inputs) != len(model["features"]):
        raise ValueError("Enter one numeric value per feature")
    if algorithm == "kmeans":
        return min(range(len(model["centres"])),
                   key=lambda index: math.dist(inputs, model["centres"][index]))
    if algorithm in {"tree", "forest"}:
        # Scikit-learn trees compare float32 feature values with float64 thresholds.
        import struct
        rounded = [struct.unpack("f", struct.pack("f", value))[0] for value in inputs]
        return sum(tree_value(tree, rounded) for tree in model["trees"]) / len(model["trees"])
    if algorithm == "linear":
        return dot(model["coefficients"], inputs) + model["intercept"]
    inputs = [(value - mean) / scale for value, mean, scale in zip(inputs, model["mean"], model["scale"], strict=True)]
    if algorithm == "logistic":
        scores = [dot(weights, inputs) + bias
                  for weights, bias in zip(model["coefficients"], model["intercept"], strict=True)]
    else:
        for index, (weights, biases) in enumerate(zip(model["weights"], model["biases"], strict=True)):
            scores = [dot(column, inputs) + bias
                      for column, bias in zip(zip(*weights, strict=True), biases, strict=True)]
            inputs = [max(0, score) for score in scores] if index < len(model["weights"]) - 1 else scores
    winner = int(scores[0] > 0) if len(scores) == 1 else max(range(len(scores)), key=scores.__getitem__)
    return model["classes"][winner]
