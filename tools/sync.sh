#!/bin/sh
# Copies code that belongs to the project repos into this site. Run from the site folder, with the repos cloned next to it.
set -e
R=..
# full demo pages that other READMEs link to
cp $R/huffman_encoder/docs/index.html $R/huffman_encoder/docs/huffman.js Huffman_Encoder/
cp $R/racing_car_game/docs/index.html $R/racing_car_game/docs/game.js Racing_Car_Game/
cp $R/ey_internship_bank_transactions_dataset/docs/index.html EY_Internship_Bank_Transactions_Dataset/
# code and data the front page uses
cp $R/officespeak/frontend/src/metrics.js demos/lib/metrics.js
cp $R/vintage-store-db/docs/vendor/* vendor/sql/
cp $R/vintage-store-db/docs/database.sql $R/vintage-store-db/docs/customer_history.sql $R/vintage-store-db/docs/intake_outcomes.sql data/
npx --yes esbuild tools/gift_entry.ts --bundle --format=esm --charset=utf8 --loader:.json=json "--alias:GIFT=$R/gift-concierge/src" --outfile=demos/lib/gift.js
