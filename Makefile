# Thin wrapper around the npm scripts, so CI can use the same target names in every project.
# The real commands live in package.json. `make` isn't installed on Meron's PC: run the npm scripts there.
.PHONY: build serve test-unit

build:
	npm run build

serve:
	npm run serve

test-unit:
	npm test
