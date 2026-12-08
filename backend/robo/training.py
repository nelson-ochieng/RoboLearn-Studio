"""Numeric tabular training worker. Only accepts bounded structured inputs."""
import csv
import io
import json
import math
import os
import sys

for variable in ("OMP_NUM_THREADS", "OPENBLAS_NUM_THREADS", "MKL_NUM_THREADS"):
    os.environ[variable] = "1"


def read_dataset(text, drop_missing):
    csv.field_size_limit(10_000)
    reader = csv.reader(io.StringIO(text), strict=True)
    names = [name.strip() for name in next(reader, [])]
    if not 2 <= len(names) <= 32 or len(set(names)) != len(names) or any(not name or len(name) > 100 for name in names):
        raise ValueError("Use 2–32 unique column names")
    data = []
    removed = 0
    for index, row in enumerate(reader):
        if index >= 5000:
            raise ValueError("CSV limit is 5,000 data rows")
        if len(row) != len(names):
            raise ValueError(f"Row {index + 2} has the wrong number of cells")
        if any(not value.strip() for value in row) and drop_missing:
            removed += 1
            continue
        data.append([float(value) for value in row])
    if len(data) < 12:
        raise ValueError("At least 12 complete numeric rows are required")
    if not all(math.isfinite(value) and abs(value) <= 1e9 for row in data for value in row):
        raise ValueError("Values must be finite numbers between -1 billion and 1 billion")
    return names, data, removed


def train(payload):
    import numpy as np
    from sklearn.cluster import KMeans
    from sklearn.ensemble import RandomForestRegressor
    from sklearn.linear_model import LinearRegression, LogisticRegression
    from sklearn.metrics import accuracy_score, mean_absolute_error, mean_squared_error, r2_score
    from sklearn.model_selection import train_test_split
    from sklearn.neural_network import MLPClassifier
    from sklearn.preprocessing import StandardScaler
    from sklearn.tree import DecisionTreeRegressor

    names, rows, removed = read_dataset(payload["csv"], payload["drop_missing"])
    data = np.array(rows)
    algorithm = payload["algorithm"]
    complexity = payload["complexity"]
    summary = {"algorithm": algorithm, "columns": names, "preview": rows[:5], "rows_removed": removed}
    if algorithm == "kmeans":
        x_train, x_test = train_test_split(data, test_size=payload["test_size"], random_state=24)
        model = KMeans(n_clusters=complexity, random_state=24, n_init=5, max_iter=100)
        model.fit(x_train)
        distances = model.transform(x_test).min(axis=1)
        return summary | {"train_rows": len(x_train), "test_rows": len(x_test),
                          "metrics": {"held_out_mean_distance": float(distances.mean())},
                          "predictions": model.predict(x_test[:10]).tolist(),
                          "model": {"centres": model.cluster_centers_.tolist(), "features": names}}

    target = payload["target"]
    if target not in names:
        raise ValueError("Choose a target column from the CSV header")
    index = names.index(target)
    features = [name for name in names if name != target]
    x, y = np.delete(data, index, axis=1), data[:, index]
    classification = algorithm in {"logistic", "mlp"}
    classes = np.unique(y)
    if classification and not 2 <= len(classes) <= 12:
        raise ValueError("Classification requires between 2 and 12 numeric class labels")
    x_train, x_test, y_train, y_test = train_test_split(
        x, y, test_size=payload["test_size"], random_state=24, stratify=y if classification else None
    )
    model = {
        "linear": LinearRegression(),
        "logistic": LogisticRegression(max_iter=300, random_state=24),
        "tree": DecisionTreeRegressor(max_depth=complexity, random_state=24),
        "forest": RandomForestRegressor(n_estimators=40, max_depth=complexity, n_jobs=1, random_state=24),
        "mlp": MLPClassifier(hidden_layer_sizes=(complexity * 2,), max_iter=250, random_state=24),
    }[algorithm]
    scaler = StandardScaler().fit(x_train) if classification else None
    model.fit(scaler.transform(x_train) if scaler else x_train, y_train)
    predictions = model.predict(scaler.transform(x_test) if scaler else x_test)
    metrics = {"accuracy": accuracy_score(y_test, predictions)} if classification else {
        "mae": mean_absolute_error(y_test, predictions),
        "rmse": math.sqrt(mean_squared_error(y_test, predictions)),
        "r2": r2_score(y_test, predictions),
    }
    export = {"features": features, "target": target}
    if hasattr(model, "coef_"):
        export.update(coefficients=model.coef_.tolist(), intercept=np.asarray(model.intercept_).tolist())
    if scaler:
        export.update(mean=scaler.mean_.tolist(), scale=scaler.scale_.tolist(), classes=classes.tolist())
    if algorithm == "mlp":
        export.update(weights=[layer.tolist() for layer in model.coefs_],
                      biases=[layer.tolist() for layer in model.intercepts_],
                      loss_curve=model.loss_curve_)
    if algorithm in {"tree", "forest"}:
        trees = [model] if algorithm == "tree" else model.estimators_
        export["trees"] = [{key: getattr(estimator.tree_, key).tolist() for key in
                            ("children_left", "children_right", "feature", "threshold", "value")}
                           for estimator in trees]
    return summary | {"train_rows": len(x_train), "test_rows": len(x_test), "metrics": metrics,
                      "actual": y_test[:10].tolist(), "predictions": predictions[:10].tolist(),
                      "model": export}


if __name__ == "__main__":
    try:
        print(json.dumps(train(json.load(sys.stdin)), allow_nan=False))
    except (ValueError, csv.Error) as error:
        print(json.dumps({"error": str(error)}))
