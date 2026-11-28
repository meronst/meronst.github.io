# Thin wrapper around the npm scripts, so CI can use the same target names in every project.
# The real commands live in package.json. `make` isn't installed on Meron's PC: run the npm scripts there.
# No typecheck or test-integration targets: this project is plain JavaScript with no database (architecture §7).
.PHONY: build serve lint rtl-check test-unit test-build test-e2e check

# smoke or full
E2E_SCOPE ?= smoke

build:
	npm run build

serve:
	npm run serve

lint:
	npm run lint

rtl-check:
	npm run rtl-check

test-unit:
	npm run test:unit

test-build:
	npm run test:build

test-e2e:
	E2E_SCOPE=$(E2E_SCOPE) npm run test:e2e

check: lint rtl-check test-unit build test-build
