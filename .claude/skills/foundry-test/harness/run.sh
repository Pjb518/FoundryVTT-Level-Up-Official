#!/bin/sh
# Runs a script file in the session.mjs browser
if [ "$1" = "--stop" ]; then curl -s -X POST http://127.0.0.1:${PW_PORT:-30777}/stop; else curl -s -m 280 -X POST --data-binary @"$1" http://127.0.0.1:${PW_PORT:-30777}/; fi
echo
