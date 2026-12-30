#!/usr/bin/env bash
set -euo pipefail
usage() {
  cat <<'USAGE'
Link the matchcut skills into your agents' skill folders (macOS, Linux). Links, not copies:
a `git pull` here updates every installed skill in place. On Windows use install.ps1.

  ./install.sh                          the shared ~/.agents/skills, plus Claude Code, Hermes and
                                        Cline when they are on this computer
  ./install.sh --targets hermes,claude  only these: agents, claude, hermes, codex, grok, gemini,
                                        copilot, opencode, cline, factory, kiro
  ./install.sh --only matchcut,ui-reel
  ./install.sh --dest /tmp/skills       any folder
  ./install.sh --list
  ./install.sh --uninstall
USAGE
}
REPO="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SKILLS="$REPO/skills"
targets=""; only=""; dest=""; mode=install
while [[ $# -gt 0 ]]; do
  case "$1" in
    --targets) targets="$2"; shift ;;
    --only) only="$2"; shift ;;
    --dest) dest="$2"; shift ;;
    --list) mode=list ;;
    --uninstall) mode=uninstall ;;
    -h|--help) usage; exit 0 ;;
    *) echo "unknown option: $1" >&2; exit 2 ;;
  esac
  shift
done

HERMES="${HERMES_HOME:-$HOME/.hermes}"
folder_for() {
  case "$1" in
    agents|codex) echo "$HOME/.agents/skills" ;;
    claude) echo "${CLAUDE_CONFIG_DIR:-$HOME/.claude}/skills" ;;
    hermes) echo "$HERMES/skills/media" ;;
    grok) echo "$HOME/.grok/skills" ;;
    gemini) echo "${GEMINI_CLI_HOME:-$HOME}/.gemini/skills" ;;
    copilot) echo "${COPILOT_HOME:-$HOME/.copilot}/skills" ;;
    opencode) echo "${XDG_CONFIG_HOME:-$HOME/.config}/opencode/skills" ;;
    cline) echo "$HOME/.cline/skills" ;;
    factory) echo "$HOME/.factory/skills" ;;
    kiro) echo "$HOME/.kiro/skills" ;;
    *) echo "unknown target: $1 (agents, claude, hermes, codex, grok, gemini, copilot, opencode, cline, factory, kiro)" >&2; exit 2 ;;
  esac
}
present() {
  local folder; folder="$(folder_for "$1")"
  case "$1" in agents) return 0 ;; hermes) [[ -d $HERMES ]] ;; *) [[ -d $(dirname "$folder") ]] ;; esac
}
folders=()
if [[ -n $dest ]]; then folders=("$dest")
elif [[ -n $targets ]]; then IFS=',' read -ra ts <<<"$targets"; for t in "${ts[@]}"; do f="$(folder_for "$t")"; [[ " ${folders[*]-} " == *" $f "* ]] || folders+=("$f"); done
else for t in agents claude hermes cline; do present "$t" && folders+=("$(folder_for "$t")"); done; fi
[[ $mode == uninstall && -z $dest ]] && folders+=("$HOME/.codex/skills" "$HERMES/skills")

wanted() { [[ -z $only ]] && return 0; [[ ",$only," == *",$1,"* ]]; }

for dir in "$SKILLS"/*/; do
  dir="${dir%/}"; name="$(basename "$dir")"
  [[ -f $dir/SKILL.md ]] || continue
  wanted "$name" || continue
  if [[ $mode == list ]]; then
    printf '%-18s %s\n' "$name" "$(grep -m1 '^description:' "$dir/SKILL.md" | sed 's/^description:[[:space:]]*//' | cut -c1-90)"
    continue
  fi
  for folder in "${folders[@]}"; do
    [[ $mode == uninstall && ! -d $folder ]] && continue
    mkdir -p "$folder"
    link="$folder/$name"
    if [[ $mode == uninstall ]]; then
      [[ -L $link && "$(readlink "$link")" == "$SKILLS"/* ]] && rm "$link" && echo "removed  $link"
      continue
    fi
    if [[ -L $link ]]; then
      if [[ "$(readlink "$link")" == "$SKILLS"/* ]]; then rm "$link"; else echo "skip     $link (links somewhere else)"; continue; fi
    elif [[ -e $link ]]; then echo "skip     $link (a real folder is there)"; continue; fi
    ln -s "$dir" "$link" && echo "linked   $link"
  done
done
if [[ $mode == install ]]; then
  echo "Done. Start a new agent session to load the skills."
  echo "Codex, Grok Build, Gemini CLI, Copilot, OpenCode, Amp, goose, Kiro and Factory read ~/.agents/skills."
  echo "An agent with no skills folder: point it at AGENTS.md in this repo."
fi
