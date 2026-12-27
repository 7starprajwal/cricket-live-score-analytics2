"""Cricket innings score experiment. Run in the cricket project environment."""
import os
os.environ["OMP_NUM_THREADS"] = "3"
os.environ["OPENBLAS_NUM_THREADS"] = "1"
os.environ["MKL_NUM_THREADS"] = "1"
import argparse
import json
from datetime import datetime
from pathlib import Path
import joblib
import numpy as np
import pandas as pd
import sklearn
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import HistGradientBoostingRegressor
from sklearn.preprocessing import OrdinalEncoder
from sklearn.metrics import mean_absolute_error, root_mean_squared_error, r2_score

CAT = ["match_type", "team", "opposition"]
NUM = ["innings_number", "over_number", "balls_bowled", "runs_so_far",
       "wickets_lost", "current_run_rate", "recent_runs", "recent_wickets"]
FEATURES = CAT + NUM
TARGET = "final_innings_score"

def scores(y, p):
    return dict(rows=len(y), mae=float(mean_absolute_error(y, p)),
                rmse=float(root_mean_squared_error(y, p)),
                r2=float(r2_score(y, p)) if len(y)>1 and np.ptp(y)>0 else None)

def predict(pkg, frame):
    x = pkg["preprocessor"].transform(frame[FEATURES])
    return pkg["model"].predict(x)

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--root", type=Path, default=Path(r"D:\Final_project_cricket_data"))
    parser.add_argument("--iterations", type=int, default=250)
    args = parser.parse_args()
    base = args.root / "candidates"
    split_path = base / "innings_20261220_163544_866653" / "split.json"
    split = json.loads(split_path.read_text(encoding="utf-8-sig"))
    ids = {k: set(map(str, split[k])) for k in ("train","validation","test")}
    all_ids = set.union(*ids.values())
    if len(all_ids) != sum(map(len, ids.values())) or not all(ids.values()):
        raise ValueError("Empty or overlapping match splits")
    df = pd.read_csv(args.root / "features" / "innings_score_dataset.csv",
                     usecols=["match_id", *FEATURES, TARGET],
                     dtype={"match_id":str, **{k:"category" for k in CAT}})
    if set(df.match_id) != all_ids or df.isna().any().any():
        raise ValueError("Split mismatch or missing data")
    if (df[TARGET] < df.runs_so_far).any():
        raise ValueError("Final score below current runs")
    tr = df.match_id.isin(ids["train"])
    va = df.match_id.isin(ids["validation"])
    sizes = [int(tr.sum()), int(va.sum()), int((~(tr|va)).sum())]
    print("Train, validation, test rows", sizes, flush=True)
    if sizes != [1322968,293487,273561]:
        raise ValueError("Row counts changed. Check source and split before comparing.")
    # Fit on training rows only. Pool rare teams to stay under the histogram bin limit.
    pre = ColumnTransformer([
        ("cats", OrdinalEncoder(max_categories=240, handle_unknown="use_encoded_value",
                                unknown_value=np.nan), CAT),
        ("nums", "passthrough", NUM)])
    x = pre.fit_transform(df.loc[tr, FEATURES])
    y = df.loc[tr, TARGET].to_numpy()
    valid = df.loc[va].copy()
    del df
    xv = pre.transform(valid[FEATURES])
    yv = valid[TARGET].to_numpy()
    model = HistGradientBoostingRegressor(
        max_iter=args.iterations, learning_rate=0.08, max_leaf_nodes=63,
        min_samples_leaf=60, l2_regularization=2.0, random_state=42,
        categorical_features=[0,1,2], early_stopping=True, scoring="loss",
        n_iter_no_change=20, verbose=1)
    model.fit(x, y, X_val=xv, y_val=yv)
    del x, y
    raw = model.predict(xv)
    # Keep raw metrics for comparison with the forests. Also report a realistic floor.
    floored = np.maximum(raw, valid.runs_so_far.to_numpy())
    report = dict(sklearn=sklearn.__version__, iterations=int(model.n_iter_),
                  split=str(split_path), rows=sizes, validation=scores(yv,raw),
                  validation_with_floor=scores(yv,floored), by_format={})
    for fmt, idx in valid.groupby("match_type", observed=True).indices.items():
        report["by_format"][str(fmt)] = scores(yv[idx],raw[idx])
    pkg = dict(model=model, preprocessor=pre, features=FEATURES,
               categorical_features=CAT, numerical_features=NUM, target=TARGET,
               model_name="HistGradientBoostingRegressor", random_state=42,
               **{"validation_"+k:v for k,v in report["validation"].items() if k!="rows"})
    out = base / datetime.now().strftime("innings_hist_%Y%m%d_%H%M%S_%f")
    out.mkdir(parents=True, exist_ok=False)
    path = out / "innings_score_hist.joblib"
    joblib.dump(pkg, path, compress=3)
    saved = joblib.load(path)
    np.testing.assert_allclose(predict(saved,valid.iloc[:100]),raw[:100],rtol=1e-9)
    report.update(size_mib=round(path.stat().st_size/2**20,3), reload_check="passed")
    result = json.dumps(report,indent=2,allow_nan=False)
    (out / "innings_hist_metrics.json").write_text(result, encoding="utf-8")
    print(result)
    print("Candidate saved in",out)
    print("Existing models unchanged. No test predictions made.")

if __name__ == "__main__":
    main()
