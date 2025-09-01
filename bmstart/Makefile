SHELL := /bin/bash

# Usage:
#   make run TOPIC="your topic" [BMAD_REPO=https://github.com/your-org/bmad.git]
#   make prompt
#   make clean

TOPIC ?=
BMAD_REPO ?= https://github.com/your-org/bmad.git

.PHONY: run prompt clean reset

run:
	@if [ -z "$(TOPIC)" ]; then echo 'Usage: make run TOPIC="your topic" [BMAD_REPO=...]'; exit 2; fi
	@chmod +x bmad_quickstart.sh
	@./bmad_quickstart.sh "$(TOPIC)" "$(BMAD_REPO)"

prompt:
	@chmod +x bmad_quickstart.sh
	@read -p "Topic: " T; \
	read -p "BMAD repo URL (or leave blank): " R; \
	./bmad_quickstart.sh "$$T" "$$R"

clean:
	@rm -rf research .venv

reset: clean
	@rm -rf bmad docs scripts bmad_quickstart.sh Makefile README.md
