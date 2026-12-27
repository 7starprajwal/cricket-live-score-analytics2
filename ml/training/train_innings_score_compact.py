"""Train a separate innings candidate. Never overwrite the deployed model."""
import os
for key in ("OMP_NUM_THREADS", "OPENBLAS_NUM_THREADS", "MKL_NUM_THREADS"):
    os.environ[key] = "1"

import argparse
import gc
import json
from datetime import datetime
from pathlib import Path
import joblib
import numpy as np
import pandas as pd
import sklearn
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from sklearn.preprocessing import OneHotEncoder

ROOT = Path(r"D:\Final_project_cricket_data")
CAT = ["match_type", "team", "opposition"]
NUM = ["innings_number", "over_number", "balls_bowled", "runs_so_far",
       "wickets_lost", "current_run_rate", "recent_runs", "recent_wickets"]
FEATURES = CAT + NUM
TARGET = "final_innings_score"
SEED = 42
PARAMS = dict(n_estimators=64, max_leaf_nodes=12000, max_depth=22,
              min_samples_leaf=5, max_features="sqrt", n_jobs=1,
              random_state=SEED, bootstrap=True)

def evaluate(df, mask, pre, forest, label):
    indices = np.flatnonzero(mask)
    if len(indices) < 2:
        raise ValueError("At least two rows required for " + label)
    actual = df[TARGET].to_numpy()[indices]
    pred = np.empty(len(indices))
    for start in range(0, len(indices), 20000):
        part = indices[start:start + 20000]
        x = pre.transform(df.iloc[part][FEATURES])
        pred[start:start + len(part)] = forest.predict(x)
    metrics = {label + "_mae": float(mean_absolute_error(actual, pred)),
               label + "_rmse": float(mean_squared_error(actual, pred)**0.5),
               label + "_r2": float(r2_score(actual, pred))}
    print(metrics, flush=True)
    return metrics

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--data-root", type=Path, default=ROOT)
    args = parser.parse_args()
    source = args.data_root / "features" / "innings_score_dataset.csv"
    out = args.data_root / "candidates" / datetime.now().strftime("innings_%Y%m%d_%H%M%S_%f")
    print("Reading", source, flush=True)
    df = pd.read_csv(source, usecols=["match_id", *FEATURES, TARGET],
                     dtype={c: "category" for c in CAT}, low_memory=False)
    df.dropna(inplace=True)
    df.reset_index(drop=True, inplace=True)
    # Same match order, shuffle, seed and split proportions as the original.
    ids = df.match_id.drop_duplicates().sample(frac=1, random_state=SEED).tolist()
    n = int(len(ids)*0.15)
    if not n:
        raise ValueError("Need at least seven distinct matches.")
    test = df.match_id.isin(ids[:n]).to_numpy()
    val = df.match_id.isin(ids[n:2*n]).to_numpy()
    train = ~(test | val)
    counts = [int(m.sum()) for m in (train, val, test)]
    print("Train / validation / test rows:", counts, flush=True)
    pre = ColumnTransformer(
        [("categorical", OneHotEncoder(handle_unknown="ignore", dtype=np.float32), CAT)],
        remainder="passthrough", sparse_threshold=1.0)
    x = pre.fit_transform(df.loc[train, FEATURES]).astype(np.float32, copy=False)
    if hasattr(x, "tocsc"):
        x = x.tocsc()
    y = df.loc[train, TARGET].to_numpy()
    params = {**PARAMS, "max_samples": min(len(y), 250000)}
    print("Training", params, flush=True)
    forest = RandomForestRegressor(**params, verbose=2).fit(x, y)
    forest.verbose = 0
    del x, y
    gc.collect()
    metrics = evaluate(df, val, pre, forest, "validation")
    metrics.update(evaluate(df, test, pre, forest, "test"))
    sample = df.loc[test, FEATURES].head(10).copy()
    expected = forest.predict(pre.transform(sample))
    del df
    out.mkdir(parents=True, exist_ok=False)
    dest = out / "innings_score_random_forest.joblib"
    package = dict(model=forest, preprocessor=pre, features=FEATURES,
                   categorical_features=CAT, numerical_features=NUM, target=TARGET,
                   model_name="Random Forest Regressor", n_estimators=params["n_estimators"],
                   random_state=SEED, **metrics)
    joblib.dump(package, dest, compress=3)
    del package, pre, forest
    gc.collect()
    saved = joblib.load(dest)
    actual = saved["model"].predict(saved["preprocessor"].transform(sample))
    np.testing.assert_allclose(actual, expected, rtol=1e-7)
    report = dict(source=str(source), parameters=params, sklearn=sklearn.__version__,
                  pandas=pd.__version__, rows_train_validation_test=counts,
                  matches_train_validation_test=[len(ids)-2*n,n,n],
                  size_mib=round(dest.stat().st_size/1024**2, 2),
                  reload_check="passed", **metrics)
    (out / "innings_score_metrics.json").write_text(
        json.dumps(report, indent=2, allow_nan=False), encoding="utf-8")
    (out / "split.json").write_text(json.dumps(dict(
        train=ids[2*n:], validation=ids[n:2*n], test=ids[:n]), default=str), encoding="utf-8")
    print("Reload check PASSED | Size (MiB):", report["size_mib"])
    print("Candidate:", dest)
    print("Original model unchanged.")

if __name__ == "__main__":
    main()
