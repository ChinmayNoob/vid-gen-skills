#!/bin/zsh
# usage: ./run.sh '<js using page, kit>' [screenshot.png]   (one call must finish inside 170 s)
curl -s -m 170 --data-binary "$1" "http://127.0.0.1:9333/run${2:+?shot=$PWD/$2}"
