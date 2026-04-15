#!/bin/bash

echo "=== SHIX VALIDATION START ==="

APP_DIR=$(pwd)

echo "Checking forbidden patterns (excluding docs)..."

if grep -R "fetch(" . --exclude-dir=.git --exclude=README.md --exclude=validate.sh --exclude=ticket_sidebar.html; then
  echo "ERROR: fetch() is not allowed outside mock"
  exit 1
fi

if grep -R "renderError" . --exclude-dir=.git --exclude=README.md --exclude=validate.sh; then
  echo "ERROR: renderError() is not allowed"
  exit 1
fi

if grep -R -n -E '(^|[^.])data\.answer([[:space:]]*([;,)\\]]|$))' . --exclude-dir=.git --exclude=README.md --exclude=validate.sh; then
  echo "ERROR: wrong response access (data.answer)"
  exit 1
fi

echo "Checking required patterns..."

if ! grep -R "validateResponse" . --exclude-dir=.git --exclude=README.md --exclude=validate.sh; then
  echo "ERROR: validateResponse() missing"
  exit 1
fi

if ! grep -R "client.request.invoke" . --exclude-dir=.git --exclude=README.md --exclude=validate.sh; then
  echo "ERROR: invoke() not used"
  exit 1
fi

echo "Checking render path..."

RENDER_COUNT=$(grep -R "renderMessage(" . --exclude-dir=.git --exclude=README.md --exclude=validate.sh | wc -l)

if [ "$RENDER_COUNT" -lt 1 ]; then
  echo "ERROR: renderMessage() not used"
  exit 1
fi

echo "Checking mock safety..."

if ! grep -R "MOCK BLOCKED" ./views/ticket_sidebar.html; then
  echo "ERROR: mock safety guard missing"
  exit 1
fi

if ! grep -R "location.hostname" ./views/ticket_sidebar.html; then
  echo "ERROR: hostname check missing in mock"
  exit 1
fi

echo "=== VALIDATION PASSED ==="
exit 0
