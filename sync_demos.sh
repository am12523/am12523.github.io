#!/bin/sh
# Copies the demo pages from the project repos into this site. Run from here, with the repos cloned next to it.
set -e
cp ../Huffman_Encoder/docs/index.html ../Huffman_Encoder/docs/huffman.js Huffman_Encoder/
cp ../Racing_Car_Game/docs/index.html ../Racing_Car_Game/docs/game.js Racing_Car_Game/
cp ../EY_Internship_Bank_Transactions_Dataset/docs/index.html EY_Internship_Bank_Transactions_Dataset/
