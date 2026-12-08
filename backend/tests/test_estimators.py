import pytest

from robo.predict import predict
from robo.training import train


@pytest.mark.parametrize("algorithm", ["linear", "logistic", "tree", "forest", "kmeans", "mlp"])
def test_estimators_train_and_export_predictions(algorithm):
    classification = algorithm in {"logistic", "mlp"}
    csv = "Feature,Target\n" + "\n".join(f"{x},{int(x >= 35) if classification else 2*x+5}" for x in range(70))
    result = train({"csv":csv, "target":"Target", "algorithm":algorithm, "complexity":3,
                    "drop_missing":False, "test_size":.25})
    assert result["train_rows"] == 52 and result["test_rows"] == 18
    assert len(result["predictions"]) == 10
    guess = predict(algorithm, result["model"], [60, 125] if algorithm == "kmeans" else [60])
    if classification:
        assert guess == 1
    elif algorithm == "kmeans":
        assert guess in range(3)
    else:
        assert abs(guess - 125) < 15
