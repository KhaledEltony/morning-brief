#!/usr/bin/env bash
# بوابة النشر: لازم التحقق ينجح قبل أي نشر للخريطة.
set -euo pipefail
cd "$(dirname "$0")/.."
node scripts/build-registry.mjs
if node validate-maps.mjs projects-registry.json projects-map.json; then
  echo "✅ التحقق نجح (0 أخطاء حرجة) — مسموح بالنشر"
else
  echo "❌ التحقق رجّع أخطاء حرجة — النشر ممنوع"
  exit 1
fi
