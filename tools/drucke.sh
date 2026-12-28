#!/bin/bash
# Druckt die Werkstattfotos aus bilder-original/ in den Bereichsfarben:
# immer Tinte plus genau eine Farbe. Braucht ImageMagick.
#   tools/drucke.sh
cd "$(dirname "$0")/.." || exit 1
TINTE='#1b1e4b'
druck() { # quelle ziel farbe hell breite
  convert "bilder-original/$1.webp" ${AUSSCHNITT:+-crop "$AUSSCHNITT" +repage} -resize "$5" -colorspace Gray -normalize -sigmoidal-contrast 5x46% \
    \( +clone -fill gray50 -colorize 100 -seed 7 +noise Gaussian -colorspace Gray -blur 0x.6 -normalize -level -45%,145% \) \
    -compose Overlay -composite \
    \( -size 1x100 gradient:"$TINTE"-"$3" -size 1x156 gradient:"$3"-"$4" -append \) -clut \
    -quality 74 "src/assets/img/druck/$2.webp"
}
druck hero            werkstatt-tisch   '#6fb99a' '#eaf6f0' 1200x &
druck detail-glasur   werkstatt-glasur  '#6fb99a' '#eaf6f0' 900x &
druck detail-scheibe  kurse-scheibe     '#2b45c4' '#d5dcfa' 1000x &
druck og              kurse-bank        '#2b45c4' '#d5dcfa' 1400x &
druck journal-glasuren journal-glasuren '#dd9c1c' '#fdeec9' 1400x &
druck journal-schale  journal-schale    '#dd9c1c' '#fdeec9' 1400x &
AUSSCHNITT='1800x770+0+390' druck hero journal-samstag '#dd9c1c' '#fdeec9' 1400x &
wait
