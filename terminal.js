"use strict";

const terminal = document.querySelector(".terminal");
const screenArea = terminal.querySelector(".screen");
const form = document.querySelector("#command-line");
const input = document.querySelector("#input");
const log = document.querySelector("#log");
const resize = document.querySelector("#resize");
const restart = document.querySelector("#restart");
const shortcuts = terminal.querySelector(".shortcuts");
const promptLabel = form.querySelector(".prompt");
const session = [];
let position = 0;
let draft = "";
let lastPrefix = "";

const topics = new Map();
for (const section of perfil.trim().split(/^\[/m)) {
  if (!section) continue;
  const [name, body] = section.split("]\n");
  topics.set(name, body.trim());
}
const commands = [...topics.keys(), "help", "ls", "cat", "pwd", "echo", "history", "clear", "exit"];
const files = [...topics.keys()].map(key => key + ".txt");

function print(text, style = "output") {
  const line = document.createElement("div");
  line.className = style;
  line.textContent = text;
  log.append(line);
  return line;
}

function choices(label, items) {
  const line = print("", "suggestions");
  if (label) line.append(label);
  for (const command of items) {
    const button = document.createElement("button");
    button.textContent = command;
    button.dataset.command = command.endsWith(".txt") ? "cat " + command : command;
    line.append(button);
  }
}

function showTopic(name) {
  if (name !== "contato") return print(topics.get(name));
  for (const row of topics.get(name).split("\n")) {
    const [label, address] = row.split(/\s+/);
    const link = document.createElement("a");
    link.href = address.startsWith("https://") ? address : "mailto:" + address;
    link.textContent = address;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    print(label.padEnd(10)).append(link);
  }
}

function respond(command, args) {
  if (topics.has(command)) return showTopic(command);
  switch (command) {
    case "help":
    case "ajuda":
      choices("Perfil", [...topics.keys()]);
      choices("Terminal", ["ls", "pwd", "history", "clear", "exit"]);
      print("cat arquivo.txt abre um arquivo. echo repete um texto.\nTab completa comandos. ↑ e ↓ percorrem o histórico.");
      break;
    case "ls": choices("", files); break;
    case "pwd": print("/home/caz1ogit"); break;
    case "echo": print(args); break;
    case "cat": {
      const topic = args.replace(/^\.\//, "").replace(/\.txt$/, "");
      if (topics.has(topic)) showTopic(topic);
      else print("Use cat <arquivo> e consulte ls.", "error");
      break;
    }
    case "history": print(session.map((item, i) => (i + 1) + "  " + item).join("\n")); break;
    case "limpar":
    case "clear": log.replaceChildren(); break;
    case "sair":
    case "exit":
      form.hidden = shortcuts.hidden = true;
      restart.hidden = false;
      print("Sessão encerrada.");
      restart.focus({preventScroll: true});
      break;
    default: print("Comando desconhecido. Digite help.", "error");
  }
}

function focusPrompt() {
  if (!form.hidden) input.focus({preventScroll: true});
}

function scrollToLatest() {
  const entries = log.querySelectorAll(".entry");
  const latest = entries[entries.length - 1];
  log.scrollTop = latest ? latest.offsetTop : log.scrollHeight;
}

function run(raw) {
  const line = raw.trim();
  if (!line || form.hidden) return;
  session.push(line);
  if (session.length > 100) session.shift();
  position = session.length;
  lastPrefix = draft = input.value = "";
  const entry = print(" " + line, "entry");
  const prompt = document.createElement("span");
  prompt.className = "prompt";
  prompt.append(...promptLabel.cloneNode(true).childNodes);
  entry.prepend(prompt);
  const [name, ...args] = line.split(/\s+/);
  respond(name.toLowerCase(), args.join(" "));
  scrollToLatest();
  if (!terminal.classList.contains("expanded")) {
    terminal.scrollIntoView({block: "nearest"});
  }
}

form.addEventListener("submit", event => {
  event.preventDefault();
  run(input.value);
  focusPrompt();
});

terminal.addEventListener("click", event => {
  const command = event.target.closest("[data-command]");
  if (command) {
    run(command.dataset.command);
    if (matchMedia("(pointer: fine)").matches) focusPrompt();
  } else if (screenArea.contains(event.target) && !event.target.closest("a, button") && !getSelection().toString()) {
    focusPrompt();
  }
});

document.querySelector("#clear").addEventListener("click", () => {
  log.replaceChildren();
  focusPrompt();
});
restart.addEventListener("click", () => {
  session.length = position = 0;
  log.replaceChildren();
  form.hidden = shortcuts.hidden = false;
  restart.hidden = true;
  choices("Nova sessão", ["help"]);
  focusPrompt();
});

function toggleSize() {
  const expanded = terminal.classList.toggle("expanded");
  resize.ariaExpanded = String(expanded);
  resize.title = resize.ariaLabel = expanded ? "Restaurar terminal" : "Expandir terminal";
  resize.querySelector("use").setAttribute("href", expanded ? "#collapse" : "#expand");
  for (const area of document.querySelectorAll("header, footer, .intro, .art")) area.inert = expanded;
  scrollToLatest();
  if (form.hidden) restart.focus();
  else focusPrompt();
}
resize.addEventListener("click", toggleSize);
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && terminal.classList.contains("expanded")) toggleSize();
});

function complete() {
  const prefix = input.value.trimStart().toLowerCase();
  // Let a second Tab leave the input when several commands match.
  if (!prefix || lastPrefix === prefix) return false;
  const options = prefix.startsWith("cat ") ? files.map(file => "cat " + file) : commands;
  const matches = options.filter(option => option.startsWith(prefix));
  if (!matches.length || matches.includes(prefix)) return false;
  if (matches.length === 1) input.value = matches[0] + (matches[0] === "cat" ? " " : "");
  else {
    lastPrefix = prefix;
    choices("", matches);
    log.scrollTop = log.scrollHeight;
  }
  return true;
}

input.addEventListener("input", () => { lastPrefix = ""; });
input.addEventListener("keydown", event => {
  if (event.isComposing) return;
  if (event.key === "ArrowUp" || event.key === "ArrowDown") {
    event.preventDefault();
    if (position === session.length) draft = input.value;
    const next = position + (event.key === "ArrowUp" ? -1 : 1);
    position = Math.max(0, Math.min(next, session.length));
    input.value = session[position] ?? draft;
    input.setSelectionRange(input.value.length, input.value.length);
  } else if (event.key === "Tab" && !event.shiftKey && complete()) {
    event.preventDefault();
  } else if (event.ctrlKey && event.key === "l") {
    event.preventDefault();
    log.replaceChildren();
  } else if (event.ctrlKey && event.key === "c" && input.selectionStart === input.selectionEnd) {
    event.preventDefault();
    input.value = "";
    position = session.length;
  }
});

const motion = document.querySelector("#motion");
const emblem = document.querySelector("#emblem");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
function setMotion(enabled) {
  emblem.src = enabled ? "assets/emblem.webp" : "assets/emblem-static.webp";
  motion.querySelector("use").setAttribute("href", enabled ? "#pause" : "#play");
  motion.querySelector("span").textContent = enabled ? "Pausar animação" : "Animar emblema";
}
motion.addEventListener("click", () => setMotion(emblem.src.endsWith("-static.webp")));
reducedMotion.addEventListener("change", () => setMotion(!reducedMotion.matches));
setMotion(!reducedMotion.matches);

const localTime = new Intl.DateTimeFormat("pt-BR", {timeZone: "America/Porto_Velho", timeStyle: "medium"});
const clock = document.querySelector("#clock");
function tick() { clock.textContent = localTime.format(new Date()); }
tick();
setInterval(tick, 1000);
if (matchMedia("(pointer: fine)").matches) focusPrompt();
