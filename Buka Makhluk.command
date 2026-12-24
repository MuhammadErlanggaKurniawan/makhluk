#!/bin/zsh
# Klik dua kali buat buka Makhluk. Tutup jendela Terminal-nya buat berhenti.
cd "${0:A:h}"
(sleep 1; open "http://127.0.0.1:8901/") &
exec python3 -m http.server 8901 --bind 127.0.0.1 --directory docs
