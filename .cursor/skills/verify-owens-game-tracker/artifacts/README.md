# Verification artifacts

Proof output from `/verify-owens-game-tracker` lives in subdirectories of this folder (`<run-id>/proof.json` and step PNGs).

`scripts/cleanup.sh` must never delete this directory. `.run/` (pids, Playwright profiles, vite logs) is scratch and is gitignored.
