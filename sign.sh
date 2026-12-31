#!/bin/sh
# usage: sign.sh <dir with unsigned release apk>. Uses KEYSTORE_B64/KEYSTORE_PASS secrets if set.
set -e
APK=$(find "$1" -type f -name '*release*.apk' ! -name 'signed.apk' | head -n1)
test -f "$APK"
BT=$(ls -d "$ANDROID_HOME"/build-tools/* | sort -V | tail -n1)
trap 'rm -f /tmp/aligned.apk /tmp/k.jks' EXIT
rm -f /tmp/aligned.apk /tmp/k.jks
if [ -n "$KEYSTORE_B64" ]; then
  echo "$KEYSTORE_B64" | base64 -d > /tmp/k.jks
  P=$KEYSTORE_PASS
else
  P=temporary
  keytool -genkeypair -keystore /tmp/k.jks -storepass "$P" -keypass "$P" -alias folio -keyalg RSA -validity 9000 -dname CN=Folio
fi
"$BT/zipalign" -p -f 4 "$APK" /tmp/aligned.apk
OUT="$(dirname "$APK")/signed.apk"
"$BT/apksigner" sign --ks /tmp/k.jks --ks-pass "pass:$P" --out "$OUT" /tmp/aligned.apk
"$BT/apksigner" verify --verbose "$OUT"
rm -f "$APK" /tmp/aligned.apk /tmp/k.jks
find "$1" -type f -name '*unsigned*.apk' -delete
