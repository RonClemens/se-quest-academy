#!/bin/sh
# Installs a pre-push hook that runs the content validator, tests and boundary check.
set -e
cd "$(dirname "$0")/.."
cat > .git/hooks/pre-push <<'H'
#!/bin/sh
npm run -s check
H
chmod +x .git/hooks/pre-push
echo "pre-push hook installed"
