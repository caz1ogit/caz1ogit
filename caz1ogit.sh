#!/usr/bin/env bash
# Terminal do perfil. A entrada seleciona um comando, sem executar código do visitante.
if [[ ${BASH_SOURCE[0]} != "$0" ]]; then
  printf 'Execute ./caz1ogit.sh em um processo separado.\n' >&2
  return 1
fi
set -u
cd -- "$(dirname -- "${BASH_SOURCE[0]}")" || exit 1

topics=()
entries=()
while IFS= read -r line; do
  if [[ $line =~ ^\[([a-z]+)\]$ ]]; then
    topics+=("${BASH_REMATCH[1]}")
    entries+=("")
  elif [[ $line == '`;' ]]; then
    break
  elif (( ${#topics[@]} )); then
    entries[${#topics[@]}-1]+="$line"$'\n'
  fi
done < perfil.js
(( ${#topics[@]} )) || exit 1

history_lines=()
red='' reset=''
if [[ -t 1 && -z ${NO_COLOR:-} ]]; then
  red=$'\033[91m'
  reset=$'\033[0m'
fi

show_topic() {
  local i
  for i in "${!topics[@]}"; do
    if [[ ${topics[i]} == "$1" ]]; then
      printf '%s' "${entries[i]}"
      return
    fi
  done
  return 1
}

run_command() {
  local cmd arg file
  read -r cmd arg <<< "$1"
  case "$cmd" in
    '') return 0 ;;
    help|ajuda)
      printf 'Perfil   %s\n' "${topics[*]}"
      printf 'Shell    ls  cat  pwd  echo  history  clear  exit\n'
      printf 'Exemplo  cat stack.txt\n' ;;
    ls) printf '%s.txt\n' "${topics[@]}" ;;
    pwd) printf '/home/caz1ogit\n' ;;
    cat)
      file=${arg#./}
      show_topic "${file%.txt}" || { printf 'Use cat <arquivo> e consulte ls.\n' >&2; return 1; } ;;
    echo) printf '%s\n' "$arg" ;;
    history) printf '%s\n' "${history_lines[@]}" ;;
    clear|limpar) if [[ -t 1 ]]; then printf '\033[2J\033[H'; fi ;;
    exit|sair) exit 0 ;;
    *) show_topic "$cmd" || { printf 'Comando desconhecido. Digite help.\n' >&2; return 127; } ;;
  esac
}

if (( $# )); then
  run_command "$*"
  exit $?
fi

complete_profile() {
  local candidate IFS=' '
  local -a options=("${topics[@]}" help ls cat pwd echo history clear exit) matches=()
  if [[ $READLINE_LINE == 'cat '* ]]; then
    options=()
    for candidate in "${topics[@]}"; do options+=("cat $candidate.txt"); done
  fi
  for candidate in "${options[@]}"; do
    [[ $candidate == "$READLINE_LINE"* ]] && matches+=("$candidate")
  done
  if (( ${#matches[@]} == 1 )); then
    READLINE_LINE=${matches[0]}
    [[ $READLINE_LINE == cat ]] && READLINE_LINE+=' '
    READLINE_POINT=${#READLINE_LINE}
  elif (( ${#matches[@]} > 1 )); then
    printf '\n%s\n' "${matches[*]}"
  fi
}

if [[ -t 0 ]]; then
  printf '%s✴  Cassio Bona%s — DevOps / Backend / Segurança\n' "$red" "$reset"
  printf 'Digite %shelp%s para ver os comandos.\n\n' "$red" "$reset"
  # Readline permite navegar pelo histórico sem avaliar expansões do Bash.
  set -o emacs
  bind -x '"\C-i":complete_profile'
fi

while IFS= read -er -p "${red}visitante@caz1ogit${reset}:~$ " line; do
  [[ $line =~ [^[:space:]] ]] || continue
  history_lines+=("$line")
  if [[ -t 0 ]]; then history -s "$line"; fi
  run_command "$line"
done
