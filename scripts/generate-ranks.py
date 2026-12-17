"""Generate ordinal wordfreq ranks for data/enable1.txt (CC BY-SA 4.0)."""
from __future__ import annotations

import os
from wordfreq import zipf_frequency

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ENABLE_PATH = os.path.join(ROOT, "data", "enable1.txt")
RANKS_PATH = os.path.join(ROOT, "data", "enable1-ranks.txt")


def main() -> None:
    with open(ENABLE_PATH, "r", encoding="utf-8") as f:
        words = [line.strip().lower() for line in f if line.strip()]

    scored: list[tuple[float, str]] = []
    for w in words:
        z = zipf_frequency(w, "en")
        if z > 0.0:
            scored.append((z, w))

    # Sort descending by Zipf frequency, breaking ties A-Z for deterministic ranks.
    scored.sort(key=lambda item: (-item[0], item[1]))
    rank_map = {word: idx + 1 for idx, (_, word) in enumerate(scored)}

    # Write 1-to-1 aligned rank per word in data/enable1.txt (0 if unranked in wordfreq).
    with open(RANKS_PATH, "w", encoding="utf-8", newline="\n") as out:
        for w in words:
            out.write(f"{rank_map.get(w, 0)}\n")

    print(f"Wrote {len(words)} ranks ({len(rank_map)} ranked, {len(words) - len(rank_map)} unranked) to {RANKS_PATH}")


if __name__ == "__main__":
    main()
