"""Exports the small JSON files the demos read, from the project repos cloned next to this one.

    python tools/build_data.py headlines kidney emoji bank peers rmp fifa calls   (or no names for all)
"""
import itertools
import json
import re
import sys
from pathlib import Path

import numpy as np
import pandas as pd

SITE = Path(__file__).resolve().parent.parent
REPOS = SITE.parent
OUT = SITE / "data"


def repo(name):
    return next(p for p in REPOS.iterdir() if p.name.lower() == name.lower())


def save(name, value):
    path = OUT / f"{name}.json"
    path.write_text(json.dumps(value, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"{path.name}: {path.stat().st_size / 1024:.0f} KB")


# Ten real tests for the guessing game, picked by hand: validation stories, clear gap, nothing grim.
ROUNDS = ["2fab0b 1bf599", "6e4d7d 828f29", "5a1d15 5e1e15", "53efdc fb46aa", "7126c9 2283c3",
          "98a40d 5f58a6", "6ab510 374484", "7a22c9 1c123b", "0e170d 264e76", "5a251a 02ae29"]


def headlines(terms=12_000, usual_idf=7.0):
    import joblib
    root = repo("headlineiq")
    sys.path.insert(0, str(root / "src"))
    m = joblib.load(root / "models/tfidf_ridge.joblib")
    slope = joblib.load(root / "models/calibration_tfidf_ridge.joblib")["calibrator"].a
    vocab, n = m["vec"].get_feature_names_out(), len(m["vec"].vocabulary_)
    coef, idf = m["ridge"].coef_, m["vec"].idf_
    keep = np.sort(np.argsort(-np.abs(coef[:n]))[:terms])
    skip = {"sentiment_compound", "sentiment_pos", "sentiment_neg"}        # would need the VADER word list
    features = {f: [round(float(mu), 5), round(float(sd), 5), round(float(c), 6)]
                for f, mu, sd, c in zip(m["features"], m["scaler"].mean_, m["scaler"].scale_, coef[n:]) if f not in skip}
    pairs = pd.read_csv(root / "data/cleaned/pairs.csv").merge(
        pd.read_csv(root / "results/pwin_distilbert.csv")[["arm_id_a", "arm_id_b", "p_a_wins"]], on=["arm_id_a", "arm_id_b"])
    pairs["key"] = pairs.arm_id_a.str[:6] + " " + pairs.arm_id_b.str[:6]
    rows = pairs.drop_duplicates("key").set_index("key").loc[ROUNDS]
    clean = lambda s: re.sub(r"\s+", " ", s.replace("\u200b", "")).strip()
    save("headlines", {
        "slope": round(float(slope), 4), "usualIdf": usual_idf, "features": features,
        "terms": {vocab[i]: [round(float(idf[i]), 2), round(float(coef[i]), 4)] for i in keep},
        "rounds": [{"a": clean(r.headline_a), "b": clean(r.headline_b), "ctr": [round(100 * r.ctr_a, 2), round(100 * r.ctr_b, 2)],
                    "views": [int(r.impressions_a), int(r.impressions_b)], "p": round(float(r.p_a_wins), 3)} for r in rows.itertuples()]})


def kidney():
    text = (repo("kidney-exchange") / "docs/pools.js").read_text()
    pools = json.loads(text[text.index("["):text.rindex("]") + 1])
    save("kidney", [{**{k: p[k] for k in ("n", "patient", "donor", "hard", "arcs")}, "plans": {c: p["plans"][c] for c in ("2", "3", "4", "none")}}
                    for p in pools if p["n"] == 16])


def emoji():
    text = (repo("emoji-label-nlp") / "docs/data.js").read_text(encoding="utf-8")
    d = json.loads(text[text.index("{"):text.rindex("}") + 1])
    d.pop("quiz")
    save("emoji", d)


def bank():
    """The internship clustering, rerun with each fix switched on and off, plus the city bubbles."""
    from sklearn.cluster import KMeans
    from sklearn.preprocessing import StandardScaler
    sys.path.insert(0, str(repo("EY_Internship_Bank_Transactions_Dataset")))
    from bank import load
    df = load()
    filler, month = df.dob_placeholder, df.date.dt.month
    runs = {}
    for fix_dob, drop_month, logs in itertools.product((0, 1), repeat=3):
        keep = (~filler & df.age.notna() & df.balance.notna()) if fix_dob else pd.Series(True, index=df.index)
        d = df[keep]
        balance = d.balance.fillna(df.balance.median())
        X = pd.DataFrame({"balance": balance, "amount": d.amount, "age": d.age.where(~filler[keep], 216).fillna(df.age.median())})
        if logs:
            X[["balance", "amount"]] = np.log10(X[["balance", "amount"]] + 1)
        if not drop_month:
            X["month"] = month[keep]
        group = KMeans(3, n_init=4, random_state=44).fit_predict(StandardScaler().fit_transform(X))
        t = pd.DataFrame({"g": group, "aug": month[keep] == 8, "nodob": filler[keep], "age": X.age, "balance": balance, "amount": d.amount})
        t = t.groupby("g").agg(rows=("aug", "size"), aug=("aug", "mean"), nodob=("nodob", "mean"), age=("age", "median"),
                               balance=("balance", "median"), amount=("amount", "median")).sort_values("rows", ascending=False)
        runs[f"{fix_dob}{drop_month}{logs}"] = [
            [int(r.rows), round(r.aug, 3), round(r.nodob, 3), round(r.age), round(r.balance), round(r.amount)] for r in t.itertuples()]
    html = (repo("EY_Internship_Bank_Transactions_Dataset") / "docs/index.html").read_text(encoding="utf-8")
    spots = re.findall(r"L\.circleMarker\(\s*\[([\d.]+), ([\d.]+)\]", html)
    tips = re.findall(r"<b>([^<]+)</b><br>([\d,]+) transactions<br>median ₹([\d,]+)<br>total ₹([\d,.]+) crore", html)
    assert len(spots) == len(tips) > 200
    num = lambda s: float(s.replace(",", ""))
    save("bank", {"runs": runs, "cities": [[t[0], round(float(a), 2), round(float(b), 2), int(num(t[1])), int(num(t[2])), num(t[3])]
                                           for (a, b), t in zip(spots, tips)]})


def peers():
    sys.path.insert(0, str(repo("Peer_Group_Analysis")))
    from peergroup import NUMBERS, PeerGroups, load
    df = load(repo("Peer_Group_Analysis") / "data/employees.csv")
    g = PeerGroups(k=3).fit(df)
    everyone = np.linalg.norm(g.encode(df), axis=1)
    own = g.score(df)
    q = np.linspace(0, 100, 201)
    save("peers", {
        "fields": NUMBERS, "mean": g.mean.round(5).tolist(), "std": g.std.round(5).tolist(), "cities": g.cities,
        "cityMean": g.city_mean.round(5).tolist(), "cityScale": round(float(g.city_scale), 5),
        "centers": g.model.cluster_centers_.round(4).tolist(), "typical": g.typical.round(4).tolist(), "cutoff": round(float(g.cutoff), 4),
        "sizes": np.bincount(g.model.labels_).tolist(),
        "everyone": np.percentile(everyone, q).round(3).tolist(), "peers": np.percentile(own["score"], q).round(3).tolist(),
        "groups": [{"age": float(d.Age.median()), "tier": float(d.PaymentTier.median()), "years": float(d.YearsAtCompany.median()),
                    "city": d.City.mode()[0], "cityShare": round(float((d.City == d.City.mode()[0]).mean()), 2)}
                   for _, d in df.groupby(own["group"])]})


def rmp():
    sys.path.insert(0, str(repo("Professor_Effectiveness_Assessment")))
    import importlib
    df = importlib.import_module("rmp").load()
    print(df.columns.tolist(), len(df))
    d = df[["avg_rating", "retake_pct"]]
    seen, gap = d.dropna(), d[d.retake_pct.isna()].avg_rating
    x, y = seen.avg_rating, seen.retake_pct
    rng = np.random.default_rng(3)
    a, b = seen.iloc[rng.choice(len(seen), 420, replace=False)], gap.iloc[rng.choice(len(gap), 1390, replace=False)]
    save("rmp", {"median": float(y.median()), "seen": [len(seen), x.sum(), y.sum(), (x * x).sum(), (y * y).sum(), (x * y).sum()],
                 "gap": [len(gap), gap.sum(), (gap * gap).sum()],
                 "points": [[round(float(p), 1), round(float(r))] for p, r in a.to_numpy()], "blanks": [round(float(p), 1) for p in b]})


def fifa():
    import statsmodels.formula.api as smf
    df = pd.read_csv(repo("Analysis_of_FIFA22_dataset_using_python") / "data/fifa22.csv").rename(columns={"rank": "rating"})
    out = df[df.passing.notna()].copy()
    roles = {"Striker": ["ST", "LS", "RS", "CF"], "Winger": ["LW", "RW", "LM", "RM"],
             "Midfielder": ["CM", "LCM", "RCM", "CDM", "LDM", "RDM", "CAM", "LAM", "RAM"],
             "Full back": ["LB", "RB", "LWB", "RWB"], "Centre back": ["CB", "LCB", "RCB"]}
    out["role"] = out.position.map({p: r for r, ps in roles.items() for p in ps})
    fits = {}
    for role in roles:
        d = out[out.role == role]
        X = np.column_stack([np.ones(len(d)), d[["attacking", "defending", "passing"]]])
        b, *_ = np.linalg.lstsq(X, d.rating, rcond=None)
        fits[role] = {"b": b.round(4).tolist(), "typical": d[["attacking", "defending", "passing"]].median().round().astype(int).tolist(), "n": len(d)}
    paid = out[(out.gender == "M") & out.wage_eur.notna()]
    paid = paid[paid.league.isin(paid.league.value_counts().loc[lambda s: s >= 100].index)]
    fit = smf.ols("log_wage ~ rating + C(league)", paid).fit()
    base = [l for l in sorted(paid.league.unique()) if f"C(league)[T.{l}]" not in fit.params][0]
    show = {"English Premier League": "Premier League", "Italian Serie A": "Serie A", "German 1. Bundesliga": "Bundesliga", "Spain Primera Division": "La Liga",
            "French Ligue 1": "Ligue 1", "English League Championship": "Championship", "USA Major League Soccer": "MLS", "Argentina Primera División": "Argentina Primera"}
    save("fifa", {"roles": fits, "slope": round(float(fit.params["rating"]), 5),
                  "leagues": {name: round(float(fit.params["Intercept"] + (0 if l == base else fit.params[f"C(league)[T.{l}]"])), 4) for l, name in show.items()}})


def calls():
    """Real calls caught and false alarms at each setting of the priority 6 detector. Needs the Kaggle data, takes 5 minutes."""
    root = repo("tempe-911-priority")
    sys.path.insert(0, str(root))
    from tempe.data import RARE
    from tempe.models import fit_predict
    from tempe.run import PERIODS, Calls
    d = Calls()
    train, test = d.split(PERIODS["2024"])
    X, X_new = d.matrices(train, test)
    scores, _ = fit_predict(X, d.y[train], X_new)
    rare = d.y[test] == RARE
    lead = scores[:, RARE] - np.delete(scores, RARE, axis=1).max(axis=1)         # above 0 is what we submitted
    settings = np.concatenate([np.linspace(5.5, .2, 36), [0], np.linspace(-.25, -4, 16)])
    save("tempe", {"total": int(rare.sum()), "calls": len(test), "used": 36,
                   "points": [[int((lead[rare] > s).sum()), int((lead[~rare] > s).sum())] for s in settings]})


if __name__ == "__main__":
    OUT.mkdir(exist_ok=True)
    jobs = dict(headlines=headlines, kidney=kidney, emoji=emoji, bank=bank, peers=peers, rmp=rmp, fifa=fifa, calls=calls)
    for name in sys.argv[1:] or jobs:
        jobs[name]()
