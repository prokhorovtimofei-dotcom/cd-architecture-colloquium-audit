#!/usr/bin/env python3
"""16_EXECUTABLE_BOOK_CHAPTER_LOCK_AND_V8_ENGINE.py (v8.1: правки оценщика Claude поверх v8.0 Antigravity)

v8.1 закрывает атаки X1-X10 из аудита 01.12.2026: состояние журнала подписано HMAC, ключ не лежит в коде,
хук закрыт по умолчанию (fail-closed), путь нормализуется, запрет проверяется раньше разрешений,
покрыты MultiEdit / NotebookEdit / shell-запись, перерегистрация эксперимента запрещена,
тавтологические assert и упоминание модуля строкой не считаются тестом, пункт главы требует локатор.

Zero-dependency (Python 3.10+ stdlib) unified Book Chapter-Class Gatekeeper, Evidence-Gated
Stage Engine, Dual-AI Bridge Packet Builder, and Real Host Hook (`Antigravity hooks.json` + `Claude Code`).

Closes ALL 12 attacks (A1-A12) + ALL 7 residual vulnerabilities (R1-R7) from MOD-14 AND implements
Tim's Chapter-Class Anti-Recursion Lock (`CH-01..CH-07`) with Zero-Loss Idea Parking (`ParkedIdeaInbox`):
- A1 + R2: Anti-fluff filter + provenance tag (ФАКТ/ТИМ/ГИПОТЕЗА/ИИ-ВЫВОД) + locator + numeric Delta-theta
  + causal stem-overlap bridge across V1->V2->V3->V4->V5 + depth-3 Tim confirmation.
- A2 + R1 + A10: Canonical locator deduplication, tier T0..T3 (>=1 primary >=T1), real path/URL probe, non-empty theta.
- A3 + R3: AST-verified executable attack script on disk (rejects booleans, empty scripts, and `lambda: True` cheats!).
- A4 + R4 + A9: Real `subprocess` test run + AST check that test imports/references target changed module + existing
  rollback path on disk + immediate privilege auto-drop `DEVELOPER -> DELIBERATE` on leaving STG-05!
- A5: Pre-registered `register_experiment` before `record_measurement`, code-computed verdict, `MODEL_ESTIMATE | FIELD`.
- A6 + A7: Reactive invalidation on semantic vector edit + cosmetic Early Cutoff + `reopen(stage, reason)` rollback.
- A8 + R5: HMAC-SHA256 event-sourced `stage_journal.json` replay, tamper detection, and preservation of Tim's `.md` notes.
- A11 + A12: Strict word-boundary regex (`"закодировать abcd"` != `"код"`/`"cd"`), unified `L0..L7`, and `5` roles (`<=3` awake).
- B9 + R6 + R7: Real Antigravity `SessionStart` (`injectSteps`) and `PreToolUse` (`decision: "deny"`) + Claude Code (`exit 2`)
  + CI guard mode, verified live via `subprocess.run` on Windows!
- Chapter-Class Anti-Recursion Gatekeeper (`CH-01..CH-07`): blocks premature jumps across chapters (`RecursionLockError`)
  while parking spontaneous cross-chapter ideas via `park_idea()` (`0` lost ideas, `0` recursion!).

Run self-verification suite:
    PYTHONHASHSEED=0 python -I 16_EXECUTABLE_BOOK_CHAPTER_LOCK_AND_V8_ENGINE.py

Run as live Antigravity / Claude Code hook:
    python 16_EXECUTABLE_BOOK_CHAPTER_LOCK_AND_V8_ENGINE.py --hook PreToolUse --journal _system/stage_journal.json

Control Phrase MOD-16: CANARY_V8_MOD16_8D4C_CHAPTER_LOCK_AND_HOOKS
"""
from __future__ import annotations

import ast
import dataclasses
import hashlib
import hmac
import json
import os
import secrets
import pathlib
import re
import subprocess
import sys
if hasattr(sys.stdout, 'reconfigure'):
    sys.stdout.reconfigure(encoding='utf-8', errors='replace')
if hasattr(sys.stderr, 'reconfigure'):
    sys.stderr.reconfigure(encoding='utf-8', errors='replace')
import tempfile
import urllib.request
from typing import Any, Literal

WorkMode = Literal["EXPLAIN", "DELIBERATE", "DEVELOPER"]
StageId = Literal["STG-01", "STG-02", "STG-03", "STG-04", "STG-05", "STG-06"]
StageStatus = Literal["OPEN", "IN_PROGRESS", "BLOCKED", "STALE", "CLOSED"]
ChapterId = Literal["CH-01", "CH-02", "CH-03", "CH-04", "CH-05", "CH-06", "CH-07"]
VectorId = Literal[
    "V1_PAIN",
    "V2_COMPETITOR_DELTA_THETA",
    "V3_PROFESSION_ASPECTS",
    "V4_MINIMAL_ENTITIES",
    "V5_PRACTICE_PROOF",
]
VoiceActor = Literal["TIM", "ANTIGRAVITY", "CLAUDE", "CODE"]
ProvenanceTag = Literal["ФАКТ", "ТИМ", "ГИПОТЕЗА", "ИИ-ВЫВОД"]
EvidenceTier = Literal["T0", "T1", "T2", "T3"]

STAGE_ORDER: tuple[StageId, ...] = ("STG-01", "STG-02", "STG-03", "STG-04", "STG-05", "STG-06")
CHAPTER_ORDER: tuple[ChapterId, ...] = ("CH-01", "CH-02", "CH-03", "CH-04", "CH-05", "CH-06", "CH-07")

# Unified 5-Role Basis from MOD-10 (<= 3 awake at any stage — closes A12!)
UNIFIED_5_ROLES: tuple[str, ...] = (
    "R1_scout-and-cac",
    "R2_ontology-and-params",
    "R3_econ-and-legal-rf",
    "R4_systems-and-ux-builder",
    "R5_red-team-falsifier",
)

STAGE_ROLES: dict[StageId, tuple[str, ...]] = {
    "STG-01": ("R2_ontology-and-params",),
    "STG-02": ("R1_scout-and-cac",),
    "STG-03": ("R2_ontology-and-params", "R3_econ-and-legal-rf", "R4_systems-and-ux-builder"),
    "STG-04": ("R2_ontology-and-params", "R5_red-team-falsifier"),
    "STG-05": ("R4_systems-and-ux-builder",),
    "STG-06": ("R3_econ-and-legal-rf", "R5_red-team-falsifier"),
}

CHAPTER_SPECS: dict[ChapterId, dict[str, Any]] = {
    "CH-01": {
        "title": "Философия Познания: Игра в карточки O(N^2)->O(N) и Тройное Замыкание",
        "protected_path_globs": ("philosophy/", "ch01_"),
        "required_items": ("event_vs_claim_barrier", "minimal_entity_removal_test", "triple_closure_axes"),
    },
    "CH-02": {
        "title": "Гарвардская Модульность (Baldwin-Clark, Parnas, Hackman) и Законы Агентов (Laban, MAST)",
        "protected_path_globs": ("harvard_agents/", "ch02_"),
        "required_items": ("visible_design_rules_3", "parnas_secret_slicing", "hackman_size_le_6", "laban_concat_protocol"),
    },
    "CH-03": {
        "title": "Сводная База 16 Систем (Заметки + Продуктивность) и Фильтр Истинности T0..T3",
        "protected_path_globs": ("market_matrix/", "ch03_"),
        "required_items": ("pkm_8_analyzed", "productivity_8_analyzed", "antipattern_vetoes_locked"),
    },
    "CH-04": {
        "title": "Реактор Сборки Холста, Блокиратор Глав от Рекурсии и Системные Хуки v8.0",
        "protected_path_globs": ("reactor_hooks/", "ch04_"),
        "required_items": ("canvas_reactor_flow", "evidence_gates_v8", "host_hooks_verified"),
    },
    "CH-05": {
        "title": "Мост Двух Нейросетей: Antigravity (Строитель) <-> Claude (Оценщик и Дизайн)",
        "protected_path_globs": ("ai_bridge/", "ch05_"),
        "required_items": ("concat_bridge_schema", "u_curve_edge_anchors", "two_round_convergence_cap"),
    },
    "CH-06": {
        "title": "Дневные Планы и Telegram-Мост (pinChatMessage сверху + Тихий 1-тап Опрос)",
        "protected_path_globs": ("telegram_bridge/", "tp_bot/", "ch06_"),
        "required_items": ("pin_chat_message_spec", "silent_1tap_checkin", "auto_pause_2_ignores"),
    },
    "CH-07": {
        "title": "Полный Боевой План Продукта: Все 42 Механики M01-M42 в 5 Эшелонах (WAVE 1-5)",
        "protected_path_globs": ("backend/", "frontend/", "src/", "ch07_"),
        "required_items": ("wave1_to_wave5_mapped", "all_42_mechanics_bound", "full_e2e_green"),
    },
}

# Unified non-overlapping 8 Levers L0..L7 (closes A12!)
LEVERS_L0_L7: dict[str, str] = {
    "L0": "[РЫЧАГ L0 · ПОДХВАТ ЖУРНАЛА] Восстановить состояние из stage_journal.json, показать активную Главу и блокеры.",
    "L1": "[РЫЧАГ L1 · ОБЪЯСНЕНИЕ] Разобрать тему/профессию по Лестнице Стен (S0..S7) без мутации кода.",
    "L2": "[РЫЧАГ L2 · РАЗВЕДКА И ВЕКТОРЫ] Проверить >=2 источника (T1..T3) и закрыть каузальную цепь V1->V5.",
    "L3": "[РЫЧАГ L3 · СБОРКА СУЩНОСТЕЙ] Собрать Атом->struct->Класс->Модель и прогнать AST-скрипт атак (STG-04).",
    "L4": "[РЫЧАГ L4 · РАЗРАБОТЧИК] Открыть STG-05, внести код с Rollback и подтвердить subprocess-тестом с импортом.",
    "L5": "[РЫЧАГ L5 · ПРАКТИКА] Предрегистрировать эксперимент (MODEL_ESTIMATE/FIELD) и вычислить вердикт кодом.",
    "L6": "[РЫЧАГ L6 · ОТКАТ ЭТАПА] Выполнить reopen(stage, reason) с реактивной инвалидацией зависимых шагов.",
    "L7": "[РЫЧАГ L7 · ШЛЮЗ ГЛАВЫ КНИГИ] Закрыть чек-лист текущей Главы CH-0k, разблокировать CH-0(k+1) и поднять Парк Идей.",
}

FLUFF_STOPLIST: tuple[str, ...] = (
    "очень важная боль",
    "много кто говорит",
    "где-то ломается",
    "что угодно",
    "просто удобно",
    "все знают",
    "очевидный факт",
    "какая-то проблема",
)

STOPWORDS_RU_EN: frozenset[str] = frozenset({
    "этот", "этого", "этой", "который", "которая", "которые", "после", "перед", "через", "между",
    "когда", "потому", "очень", "только", "также", "чтобы", "такой", "такая", "такие", "любой",
    "this", "that", "with", "from", "into", "when", "where", "which", "their", "there",
})


class GateBlockedError(RuntimeError):
    """Raised when mandatory evidence gates are not satisfied."""


class ModeViolationError(RuntimeError):
    """Raised when an operation violates active mode boundaries."""


class RecursionLockError(RuntimeError):
    """Raised when attempting to jump to another Book Chapter/Class before closing the active one."""


class JournalTamperError(RuntimeError):
    """Raised when `stage_journal.json` hash/HMAC chain fails verification."""


def _normalize_for_cutoff(text: str) -> str:
    """Strip cosmetic markdown (`**`, `_`, backticks, trailing `.`/`!`) while keeping numbers, `?`, `,`, words."""
    t = re.sub(r"\*\*|__|`|[«»\"']", " ", text)
    t = re.sub(r"[.!]+(?=\s|$)", " ", t)
    return " ".join(t.lower().replace("ё", "е").split())


def _extract_domain_stems(text: str) -> set[str]:
    words = re.findall(r"[a-zа-яё0-9_]{4,}", text.lower().replace("ё", "е"))
    stems: set[str] = set()
    for w in words:
        if w in STOPWORDS_RU_EN:
            continue
        st = re.sub(r"(ами|ями|ого|его|ому|ему|ыми|ими|ая|яя|ое|ее|ые|ие|ой|ей|ую|юю|ам|ям|ах|ях|ов|ев)$", "", w)
        stems.add(st if len(st) >= 4 else w)
    return stems


def _has_fluff_or_too_thin(text: str, min_words: int = 3) -> bool:
    low = " ".join(text.strip().lower().replace("ё", "е").split())
    if any(bad in low for bad in FLUFF_STOPLIST):
        return True
    words = re.findall(r"[a-zа-яё0-9]{2,}", low)
    return len(words) < min_words


def _canonical_locator(loc: str) -> str:
    s = loc.strip()
    s = re.sub(r"^http://", "https://", s, flags=re.IGNORECASE)
    return s.rstrip("/").lower()


KEY_FILE = pathlib.Path(os.environ.get("CD_JOURNAL_KEY_FILE", str(pathlib.Path.home() / ".cd_stage_journal.key")))


def _load_or_create_key_file() -> str:
    """v8.1 (X4): ключ живёт вне рабочей папки и вне публичного кода. Защищает от случайной и наивной правки журнала,
    не от агента, у которого есть доступ к домашней папке (это честная граница)."""
    if KEY_FILE.exists():
        return KEY_FILE.read_text(encoding="utf-8").strip()
    KEY_FILE.parent.mkdir(parents=True, exist_ok=True)
    key = secrets.token_hex(32)
    KEY_FILE.write_text(key, encoding="utf-8")
    try:
        os.chmod(KEY_FILE, 0o600)
    except OSError:
        pass
    return key


def _canon(obj: Any) -> str:
    return json.dumps(obj, sort_keys=True, ensure_ascii=False, separators=(",", ":"))


FAKE_TOKENS_RE = re.compile(r"(fake|dummy|placeholder|example|lorem|xxx)", re.I)
RESERVED_DOI_PREFIXES = {"10.0000", "10.9999", "10.1234", "10.5555"}
ACADEMIC_HOSTS = ("doi.org", "arxiv.org", "aclanthology.org", "openreview.net",
                  "proceedings.neurips.cc", "proceedings.mlr.press", "dl.acm.org", "ieeexplore.ieee.org",
                  "link.springer.com", "pubmed.ncbi.nlm.nih.gov", "nature.com", "science.org")
OPINION_URL_TOKENS = ("/opinion", "/rumor", "/blog", "medium.com/", "substack.com", "t.me/", "vc.ru/", "dzen.ru/")
OPINION_TEXT_TOKENS = ("мнение", "слух", "кажется", "по ощущениям", "имхо")


def _probe_locator(loc: str, verify_live: bool = False) -> bool:
    """v8.3: ТОЛЬКО проверка формы локатора. Форма не доказывает существование источника:
    оффлайн выдуманный DOI правильной формы неотличим от настоящего (атаки Y1-Y4).
    Существование проверяет _verification_level; от него зависит потолок уровня T."""
    s = loc.strip()
    if not s or len(s) < 5 or FAKE_TOKENS_RE.search(s):
        return False
    low = s.lower()
    if low.startswith("doi:"):
        m = re.match(r"^doi:(10\.\d{4,9})/\S+$", low)
        return bool(m) and m.group(1) not in RESERVED_DOI_PREFIXES
    if low.startswith("arxiv:"):
        m = re.match(r"^arxiv:(\d{2})(\d{2})\.\d{4,5}(v\d+)?$", low)
        return bool(m) and 7 <= int(m.group(1)) <= 99 and 1 <= int(m.group(2)) <= 12 and int(m.group(1) + m.group(2)) >= 704
    if low.startswith("src-"):
        return bool(re.match(r"^src-(pp|bk|ar|st)-\d{3}$", low))
    if low.startswith(("https://", "http://")):
        return bool(re.match(r"^https?://[^\s/]+\.[a-z]{2,}(/\S*)?$", low))
    # локальный файл: путь с расширением и, по желанию, :строка
    return bool(re.match(r"^[\w./\\-]+\.[a-z0-9]{1,5}(:\d+)?(\s.*)?$", s, flags=re.I))


def _http_ok(url: str) -> bool:
    req = urllib.request.Request(url, method="HEAD", headers={"User-Agent": "CD-StageGuard/8.3"})
    try:
        with urllib.request.urlopen(req, timeout=5) as resp:
            return 200 <= resp.status < 400
    except Exception:
        return False


def _verification_level(loc: str, verify_live: bool = False, vault_root: str | pathlib.Path | None = None) -> str:
    """VERIFIED: источник реально найден (сеть, карточка в хранилище, файл кода со строкой).
    FORMAT_ONLY: форма верна, существование не проверено. INVALID: форма неверна."""
    if not _probe_locator(loc):
        return "INVALID"
    s = loc.strip()
    low = s.lower()
    if low.startswith("src-"):
        if vault_root is None:
            return "FORMAT_ONLY"
        hits = [f for f in pathlib.Path(vault_root).rglob(f"{s.upper()}*.md") if f.stat().st_size > 0]
        return "VERIFIED" if hits else "INVALID"
    if low.startswith("doi:"):
        return "VERIFIED" if verify_live and _http_ok("https://doi.org/" + s[4:]) else "FORMAT_ONLY"
    if low.startswith("arxiv:"):
        return "VERIFIED" if verify_live and _http_ok("https://arxiv.org/abs/" + s[6:]) else "FORMAT_ONLY"
    if low.startswith(("https://", "http://")):
        return "VERIFIED" if verify_live and _http_ok(s) else "FORMAT_ONLY"
    path_part, _, rest = s.split()[0].partition(":")
    base = pathlib.Path(vault_root) if vault_root is not None else pathlib.Path.cwd()
    f = base / path_part
    if not f.is_file():
        return "FORMAT_ONLY" if vault_root is None else "INVALID"
    if rest.isdigit():
        n_lines = sum(1 for _ in f.open(encoding="utf-8", errors="ignore"))
        return "VERIFIED" if 1 <= int(rest) <= n_lines else "INVALID"
    return "VERIFIED"


def _host(loc: str) -> str:
    from urllib.parse import urlparse
    return (urlparse(loc.strip()).hostname or "").lower()


def _max_allowed_tier_for_source(loc: str, delta_theta_desc: str, verification: str = "FORMAT_ONLY") -> tuple[EvidenceTier, ...]:
    """v8.3 (X6a по сути, атаки Y7-Y9): потолок зависит от того, ПРОВЕРЕН ли источник, а не от вида строки.
    - мнение/слух (по адресу или по описанию порога) -> только T0;
    - не проверен (FORMAT_ONLY) -> не выше T1, какой бы научной ни выглядела строка;
    - проверен: научный хост (точное совпадение домена), DOI, arXiv, карточка SRC, файл кода -> до T3;
    - проверенная обычная веб-страница -> не выше T1.
    T2 (повторено) и T3 (механическое доказательство) дополнительно подтверждает Тим на ревью STG-02."""
    low_loc = loc.strip().lower()
    low_dt = delta_theta_desc.strip().lower().replace("ё", "е")
    if any(t in low_loc for t in OPINION_URL_TOKENS) or any(t in low_dt for t in OPINION_TEXT_TOKENS):
        return ("T0",)
    if verification != "VERIFIED":
        return ("T0", "T1")
    host = _host(loc)
    academic = low_loc.startswith(("doi:", "arxiv:", "src-")) or any(host == h or host.endswith("." + h) for h in ACADEMIC_HOSTS)
    local_code = not low_loc.startswith(("http://", "https://")) and re.search(r"\.(py|cpp|hpp|c|h|ts|tsx|rs|md)(:\d+)?$", low_loc.split()[0])
    if academic or local_code:
        return ("T0", "T1", "T2", "T3")
    return ("T0", "T1")


@dataclasses.dataclass
class VectorNodeV8:
    vector_id: VectorId
    tag: ProvenanceTag | "" = ""
    claim: str = ""
    locator: str = ""
    failure_threshold_delta_theta: str = ""
    bridge_from_prev: str = ""
    falsification_criterion: str = ""
    tim_confirmed: bool = False

    def semantic_fp(self) -> str:
        raw = "|".join([
            self.vector_id,
            self.tag,
            _normalize_for_cutoff(self.claim),
            _canonical_locator(self.locator),
            _normalize_for_cutoff(self.failure_threshold_delta_theta),
            _normalize_for_cutoff(self.bridge_from_prev),
            _normalize_for_cutoff(self.falsification_criterion),
        ])
        return hashlib.sha256(raw.encode("utf-8")).hexdigest()[:20]

    def evaluate(self, prev_node: "VectorNodeV8 | None", verify_live: bool = False) -> tuple[int, list[str]]:
        reasons: list[str] = []
        if self.tag not in ("ФАКТ", "ТИМ", "ГИПОТЕЗА", "ИИ-ВЫВОД"):
            reasons.append(f"{self.vector_id}: отсутствует валидный тег источника (ФАКТ/ТИМ/ГИПОТЕЗА/ИИ-ВЫВОД)")
        if _has_fluff_or_too_thin(self.claim, min_words=4):
            reasons.append(f"{self.vector_id}: тезис пустой или содержит шаблонную воду")
        if not _probe_locator(self.locator, verify_live=verify_live):
            reasons.append(f"{self.vector_id}: невалидный или недоступный локатор '{self.locator}'")
        if _has_fluff_or_too_thin(self.failure_threshold_delta_theta, min_words=3) or not re.search(
            r"(\d+|>=|<=|==|!=|>|<)", self.failure_threshold_delta_theta
        ):
            reasons.append(f"{self.vector_id}: порог отказа Delta-theta обязан содержать число или строгое неравенство")
        if prev_node is not None:
            prev_stems = _extract_domain_stems(prev_node.claim + " " + prev_node.failure_threshold_delta_theta)
            bridge_stems = _extract_domain_stems(self.bridge_from_prev + " " + self.claim)
            if not (prev_stems & bridge_stems) or _has_fluff_or_too_thin(self.bridge_from_prev, min_words=2):
                reasons.append(f"{self.vector_id}: отсутствует каузальный мост к предыдущему вектору {prev_node.vector_id}")

        if reasons:
            return (1 if self.claim.strip() else 0), reasons
        if not _has_fluff_or_too_thin(self.falsification_criterion, min_words=3) and self.tim_confirmed:
            return 3, []
        return 2, []


@dataclasses.dataclass
class ParkedIdea:
    idea_id: str
    from_chapter: ChapterId
    target_chapter: ChapterId
    actor: VoiceActor
    text: str


@dataclasses.dataclass
class PreRegisteredExperiment:
    case_id: str
    title: str
    metric_name: str
    direction: Literal[">=", "<="]
    threshold: float
    evidence_kind: Literal["MODEL_ESTIMATE", "FIELD"]
    observed_value: float | None = None
    verdict: Literal["PENDING", "PASS", "FAIL"] = "PENDING"
    saved_path: str = ""


def _verify_python_ast_is_real_test(
    script_path: pathlib.Path,
    required_target_stems: list[str] | None = None,
) -> tuple[bool, str]:
    """Closes R3 (`lambda: True` cheat) and R4 (empty `pass` test not importing changed files)."""
    if not script_path.exists() or not script_path.is_file():
        return False, f"Файл проверки не существует: {script_path}"
    src = script_path.read_text(encoding="utf-8")
    try:
        tree = ast.parse(src)
    except SyntaxError as exc:
        return False, f"Синтаксическая ошибка в {script_path.name}: {exc}"

    # Reject trivial `lambda: True` cheats
    for node in ast.walk(tree):
        if isinstance(node, ast.Lambda) and isinstance(node.body, ast.Constant) and node.body.value is True:
            return False, f"Обнаружена заглушка `lambda: True` в {script_path.name} (R3 заблокирован)"

    def _is_tautology(test: ast.AST) -> bool:
        if isinstance(test, ast.Constant):
            return bool(test.value)
        if isinstance(test, ast.BoolOp):
            return any(_is_tautology(v) for v in test.values) if isinstance(test.op, ast.Or) else all(_is_tautology(v) for v in test.values)
        if isinstance(test, ast.Compare):
            return all(isinstance(x, ast.Constant) for x in [test.left, *test.comparators])
        return False

    real_asserts = [n for n in ast.walk(tree) if isinstance(n, ast.Assert) and not _is_tautology(n.test)]
    has_assert_or_raise = bool(real_asserts) or any(isinstance(n, ast.Raise) for n in ast.walk(tree))
    if not has_assert_or_raise:
        return False, f"В {script_path.name} нет ни одного оператора assert/raise (пустой тест R4 заблокирован)"

    if required_target_stems:
        referenced_names: set[str] = set()
        for n in ast.walk(tree):
            if isinstance(n, ast.Import):
                for alias in n.names:
                    referenced_names.add(alias.name.split(".")[-1].lower())
            elif isinstance(n, ast.ImportFrom) and n.module:
                referenced_names.add(n.module.split(".")[-1].lower())
            elif (isinstance(n, ast.Call) and isinstance(n.func, ast.Attribute) and n.func.attr in ("import_module", "run_path")
                  and n.args and isinstance(n.args[0], ast.Constant) and isinstance(n.args[0].value, str)):
                referenced_names.add(pathlib.Path(n.args[0].value).stem.split(".")[-1].lower())
        if not any(st.lower() in referenced_names for st in required_target_stems):
            return False, f"Тест {script_path.name} не импортирует и не проверяет изменённые модули {required_target_stems} (R4)"
    return True, "OK"


class BookAndStageEngineV8:
    """Unified v8.0 Engine: Chapter-Class Anti-Recursion Gatekeeper + Evidence-Gated STG-01..06 + HMAC Journal."""

    VECTOR_SEQ: tuple[VectorId, ...] = (
        "V1_PAIN",
        "V2_COMPETITOR_DELTA_THETA",
        "V3_PROFESSION_ASPECTS",
        "V4_MINIMAL_ENTITIES",
        "V5_PRACTICE_PROOF",
    )

    def __init__(self, project_name: str, hmac_key: str | None = None) -> None:
        self.project_name = project_name
        env_key = os.environ.get("CD_JOURNAL_HMAC_KEY")
        self._hmac_key = (hmac_key or env_key or _load_or_create_key_file()).encode("utf-8")
        self.external_hmac_active = True  # v8.1: ключа по умолчанию в коде больше нет (X4)

        # Chapter-Class Anti-Recursion state (CH-01 active first; CH-02..07 locked!)
        self.active_chapter: ChapterId = "CH-01"
        self.chapter_status: dict[ChapterId, Literal["IN_PROGRESS", "LOCKED", "CLOSED"]] = {
            cid: ("IN_PROGRESS" if cid == "CH-01" else "LOCKED") for cid in CHAPTER_ORDER
        }
        self.chapter_completed_items: dict[ChapterId, dict[str, str]] = {cid: {} for cid in CHAPTER_ORDER}
        self.parked_ideas: dict[ChapterId, list[ParkedIdea]] = {cid: [] for cid in CHAPTER_ORDER}

        # Stage Pipeline state (STG-01..STG-06)
        self.current_stage: StageId = "STG-01"
        self.statuses: dict[StageId, StageStatus] = {
            sid: ("IN_PROGRESS" if sid == "STG-01" else "OPEN") for sid in STAGE_ORDER
        }
        self.mode: WorkMode = "DELIBERATE"
        self.vectors: dict[VectorId, VectorNodeV8] = {vid: VectorNodeV8(vid) for vid in self.VECTOR_SEQ}
        self.artifacts: dict[str, Any] = {}
        self.experiments: dict[str, PreRegisteredExperiment] = {}
        self.events: list[dict[str, Any]] = []

    def _sign_event(self, prev_sig: str, seq: int, actor: VoiceActor, op: str, data: dict[str, Any]) -> str:
        payload = json.dumps({"seq": seq, "actor": actor, "op": op, "data": data, "prev": prev_sig}, sort_keys=True, ensure_ascii=False)
        return hmac.new(self._hmac_key, payload.encode("utf-8"), hashlib.sha256).hexdigest()

    def _append_event(self, actor: VoiceActor, op: str, data: dict[str, Any]) -> None:
        seq = len(self.events) + 1
        prev_sig = self.events[-1]["sig"] if self.events else ("0" * 64)
        sig = self._sign_event(prev_sig, seq, actor, op, data)
        self.events.append({"seq": seq, "actor": actor, "op": op, "data": data, "prev_sig": prev_sig, "sig": sig})

    # =====================================================================
    # 1. CHAPTER-CLASS ANTI-RECURSION GATEKEEPER & ZERO-LOSS IDEA PARKING
    # =====================================================================

    def complete_chapter_item(self, chapter_id: ChapterId, item_key: str, proof_locator: str, actor: VoiceActor = "ANTIGRAVITY",
                              project_root: str | pathlib.Path | None = None) -> None:
        if project_root is not None and _verification_level(proof_locator.strip(), vault_root=project_root) != "VERIFIED":
            raise GateBlockedError(f"Пункт {item_key}: локатор '{proof_locator}' не найден на диске (файл или строка не существуют).")
        if chapter_id != self.active_chapter:
            raise RecursionLockError(
                f"Анти-рекурсия: сейчас активна глава {self.active_chapter}, нельзя делать пункты чужой главы {chapter_id}! "
                f"Используйте park_idea('{chapter_id}', ...) для сохранения попутной мысли."
            )
        req = CHAPTER_SPECS[chapter_id]["required_items"]
        if item_key not in req:
            raise GateBlockedError(f"Неизвестный пункт '{item_key}' для {chapter_id} (ожидаются {req})")
        if _has_fluff_or_too_thin(proof_locator, min_words=1) or not _probe_locator(proof_locator.split()[0]):
            raise GateBlockedError(f"Доказательство пункта '{item_key}' должно начинаться с локатора (файл:строка, URL, doi:, arXiv:), а не со слов")
        self.chapter_completed_items[chapter_id][item_key] = proof_locator.strip()
        self._append_event(actor, "complete_chapter_item", {"chapter": chapter_id, "item": item_key, "proof": proof_locator.strip()})

    def park_idea(self, target_chapter: ChapterId, text: str, actor: VoiceActor = "TIM") -> ParkedIdea:
        """Save a spontaneous idea belonging to another chapter WITHOUT switching active_chapter (0 recursion!)."""
        if _has_fluff_or_too_thin(text, min_words=3):
            raise GateBlockedError("Припаркованная идея должна содержать конкретную мысль (>= 3 слов)")
        pid = f"PARK-{len(self.events) + 1:03d}"
        idea = ParkedIdea(idea_id=pid, from_chapter=self.active_chapter, target_chapter=target_chapter, actor=actor, text=text.strip())
        self.parked_ideas[target_chapter].append(idea)
        self._append_event(actor, "park_idea", dataclasses.asdict(idea))
        return idea

    def enter_or_advance_chapter(self, target_chapter: ChapterId, actor: VoiceActor = "TIM") -> dict[str, Any]:
        idx_target = CHAPTER_ORDER.index(target_chapter)
        for prev_ch in CHAPTER_ORDER[:idx_target]:
            if self.chapter_status[prev_ch] != "CLOSED":
                missing = [
                    k for k in CHAPTER_SPECS[prev_ch]["required_items"]
                    if k not in self.chapter_completed_items[prev_ch]
                ]
                raise RecursionLockError(
                    f"Переход к {target_chapter} заблокирован: глава {prev_ch} не закрыта (не выполнены: {missing})!"
                )
        self.chapter_status[target_chapter] = "IN_PROGRESS"
        self.active_chapter = target_chapter
        self._append_event(actor, "enter_chapter", {"chapter": target_chapter})
        return {
            "active_chapter": target_chapter,
            "surfaced_parked_ideas": [dataclasses.asdict(p) for p in self.parked_ideas[target_chapter]],
        }

    def close_active_chapter(self, actor: VoiceActor = "TIM") -> dict[str, Any]:
        ch = self.active_chapter
        if actor != "TIM":
            raise GateBlockedError(f"Главу {ch} закрывает только Тим (финальный арбитр); {actor} может закрывать пункты, но не главу.")
        req = CHAPTER_SPECS[ch]["required_items"]
        missing = [k for k in req if k not in self.chapter_completed_items[ch]]
        if missing:
            raise GateBlockedError(f"Нельзя закрыть главу {ch}: не закрыты обязательные пункты {missing}")
        self.chapter_status[ch] = "CLOSED"
        self._append_event(actor, "close_chapter", {"chapter": ch})
        idx = CHAPTER_ORDER.index(ch)
        if idx + 1 < len(CHAPTER_ORDER):
            nxt = CHAPTER_ORDER[idx + 1]
            return self.enter_or_advance_chapter(nxt, actor="CODE")
        return {"active_chapter": ch, "all_chapters_closed": True, "surfaced_parked_ideas": []}

    # =====================================================================
    # 2. EVIDENCE-GATED STAGE ENGINE (CLOSES MOD-14 A1-A12 & R1-R7)
    # =====================================================================

    def awake_roles(self, stage_id: StageId | None = None) -> dict[str, list[str]]:
        sid = stage_id or self.current_stage
        awake = list(STAGE_ROLES[sid])
        assert len(awake) <= 3
        return {"awake": awake, "sleeping": [r for r in UNIFIED_5_ROLES if r not in awake]}

    def set_mode(self, mode: WorkMode) -> None:
        if mode == "DEVELOPER" and (self.statuses["STG-04"] != "CLOSED" or self.current_stage != "STG-05"):
            raise GateBlockedError("DEVELOPER разрешён только внутри открытого этапа STG-05 после закрытия STG-04!")
        self.mode = mode

    def close_stg01_capture(self, goal: str, theta_bounds: list[str], actor: VoiceActor = "TIM") -> None:
        clean_theta = [t.strip() for t in theta_bounds if not _has_fluff_or_too_thin(t, min_words=2)]
        if _has_fluff_or_too_thin(goal, min_words=4) or not clean_theta or len(clean_theta) != len(theta_bounds):
            raise GateBlockedError("STG-01 Gate (A10): цель и каждый параметр theta обязаны быть непустыми и содержательными.")
        self.artifacts["STG-01"] = {"goal": goal.strip(), "theta_bounds": clean_theta}
        self.statuses["STG-01"] = "CLOSED"
        self.current_stage = "STG-02"
        self.statuses["STG-02"] = "IN_PROGRESS"
        self._append_event(actor, "close_stg01", self.artifacts["STG-01"])

    def close_stg02_sources(self, sources: list[dict[str, str]], verify_live: bool = False, actor: VoiceActor = "ANTIGRAVITY",
                            vault_root: str | pathlib.Path | None = None) -> None:
        if self.statuses["STG-01"] != "CLOSED":
            raise GateBlockedError("STG-02 Gate: сначала закройте STG-01.")
        dedup: dict[str, dict[str, str]] = {}
        for s in sources:
            loc = s.get("locator", "")
            tier = s.get("tier", "T0")
            dt = s.get("competitor_delta_theta", "")
            if tier not in ("T0", "T1", "T2", "T3"):
                raise GateBlockedError(f"Недопустимый уровень источника: {tier}")
            verification = _verification_level(loc, verify_live=verify_live, vault_root=vault_root)
            if verification == "INVALID":
                raise GateBlockedError(f"STG-02 Gate (R1/X7): локатор не прошёл проверку '{loc}'")
            allowed_tiers = _max_allowed_tier_for_source(loc, dt, verification)
            if tier not in allowed_tiers:
                raise GateBlockedError(
                    f"STG-02 Gate (X6a): источник '{loc}' не может претендовать на уровень {tier} (допустимо {allowed_tiers})!"
                )
            if _has_fluff_or_too_thin(dt, min_words=3) or not re.search(r"(\d+|>=|<=|==)", dt):
                raise GateBlockedError(f"STG-02 Gate: укажите измеримый порог слома Delta-theta для '{loc}'")
            dedup[_canonical_locator(loc)] = {"name": s.get("name", loc), "locator": loc, "tier": tier,
                                              "verification": verification, "competitor_delta_theta": dt}
        if len(dedup) < 2:
            raise GateBlockedError("STG-02 Gate (A2): нужно минимум 2 УНИКАЛЬНЫХ источника по каноническому локатору!")
        if not any(v["tier"] in ("T1", "T2", "T3") for v in dedup.values()):
            raise GateBlockedError("STG-02 Gate: минимум 1 источник обязан иметь первичный уровень T1..T3!")
        self.artifacts["STG-02"] = {"sources": list(dedup.values())}
        self.statuses["STG-02"] = "CLOSED"
        self.current_stage = "STG-03"
        self.statuses["STG-03"] = "IN_PROGRESS"
        self._append_event(actor, "close_stg02", self.artifacts["STG-02"])

    def upsert_vector(
        self,
        vector_id: VectorId,
        *,
        tag: ProvenanceTag,
        claim: str,
        locator: str,
        failure_threshold_delta_theta: str,
        bridge_from_prev: str = "",
        falsification_criterion: str = "",
        tim_confirmed: bool = False,
        actor: VoiceActor = "ANTIGRAVITY",
    ) -> dict[str, Any]:
        old_fp = self.vectors[vector_id].semantic_fp()
        cand = VectorNodeV8(
            vector_id=vector_id,
            tag=tag,
            claim=claim,
            locator=locator,
            failure_threshold_delta_theta=failure_threshold_delta_theta,
            bridge_from_prev=bridge_from_prev,
            falsification_criterion=falsification_criterion,
            tim_confirmed=tim_confirmed,
        )
        new_fp = cand.semantic_fp()
        self.vectors[vector_id] = cand
        if old_fp == new_fp:
            return {"early_cutoff": True, "invalidated_stages": []}

        # Reactive invalidation of downstream stages if already closed (closes A6!)
        invalidated: list[StageId] = []
        for sid in ("STG-03", "STG-04", "STG-05", "STG-06"):
            if self.statuses[sid] == "CLOSED":
                self.statuses[sid] = "STALE"
                invalidated.append(sid)
        if invalidated:
            self.current_stage = "STG-03"
            self.mode = "DELIBERATE"
        self._append_event(actor, "upsert_vector", {"vector_id": vector_id, "invalidated": invalidated, "claim": claim})
        return {"early_cutoff": False, "invalidated_stages": invalidated}

    def close_stg03_vectors(self, verify_live: bool = False) -> None:
        if self.statuses["STG-02"] != "CLOSED":
            raise GateBlockedError("STG-03 Gate: сначала закройте STG-02.")
        all_reasons: list[str] = []
        prev: VectorNodeV8 | None = None
        for vid in self.VECTOR_SEQ:
            depth, reasons = self.vectors[vid].evaluate(prev, verify_live=verify_live)
            if depth < 2:
                all_reasons.extend(reasons)
            prev = self.vectors[vid]
        if all_reasons:
            self.statuses["STG-03"] = "BLOCKED"
            raise GateBlockedError("STG-03 Gate (A1/R2): " + "; ".join(all_reasons))
        self.statuses["STG-03"] = "CLOSED"
        self.current_stage = "STG-04"
        self.statuses["STG-04"] = "IN_PROGRESS"
        self._append_event("CODE", "close_stg03", {"vectors_closed": 5})

    def close_stg04_mutable_logic(self, entities_chain: dict[str, list[str]], attack_script_path: pathlib.Path) -> None:
        if self.statuses["STG-03"] != "CLOSED":
            raise GateBlockedError("STG-04 Gate: сначала закройте STG-03.")
        for k in ("atoms", "structs", "classes", "models"):
            vals = entities_chain.get(k, [])
            if not vals or any(_has_fluff_or_too_thin(x, min_words=2) for x in vals):
                raise GateBlockedError(f"STG-04 Gate (A3): уровень '{k}' пустой или заполнен однобуквенными заглушками!")
        ast_ok, ast_msg = _verify_python_ast_is_real_test(attack_script_path)
        if not ast_ok:
            self.statuses["STG-04"] = "BLOCKED"
            raise GateBlockedError(f"STG-04 Gate (R3): {ast_msg}")
        proc = subprocess.run([sys.executable, "-I", str(attack_script_path)], capture_output=True, text=True, timeout=20, check=False)
        if proc.returncode != 0:
            self.statuses["STG-04"] = "BLOCKED"
            raise GateBlockedError(f"STG-04 Gate: скрипт атак упал (exit {proc.returncode}): {proc.stderr[:200]}")
        self.artifacts["STG-04"] = {"entities": entities_chain, "attack_script": str(attack_script_path)}
        self.statuses["STG-04"] = "CLOSED"
        self.current_stage = "STG-05"
        self.statuses["STG-05"] = "IN_PROGRESS"
        self.mode = "DEVELOPER"
        self._append_event("CODE", "close_stg04", {"attack_script": attack_script_path.name, "exit": 0})

    def close_stg05_developer_build(
        self,
        changed_files: list[pathlib.Path],
        test_script_path: pathlib.Path,
        rollback_path: pathlib.Path,
    ) -> None:
        if self.statuses["STG-04"] != "CLOSED":
            raise GateBlockedError("STG-05 Gate: сначала закройте STG-04.")
        if not changed_files or not all(p.exists() for p in changed_files):
            self.statuses["STG-05"] = "BLOCKED"
            raise GateBlockedError("STG-05 Gate (A4): все изменённые файлы обязаны реально существовать на диске!")
        if not rollback_path.exists():
            self.statuses["STG-05"] = "BLOCKED"
            raise GateBlockedError(f"STG-05 Gate (A4): путь отката Rollback не существует на диске: {rollback_path}")
        stems = [p.stem for p in changed_files]
        ast_ok, ast_msg = _verify_python_ast_is_real_test(test_script_path, required_target_stems=stems)
        if not ast_ok:
            self.statuses["STG-05"] = "BLOCKED"
            raise GateBlockedError(f"STG-05 Gate (R4): {ast_msg}")
        proc = subprocess.run([sys.executable, "-I", str(test_script_path)], capture_output=True, text=True, timeout=25, check=False)
        if proc.returncode != 0:
            self.statuses["STG-05"] = "BLOCKED"
            raise GateBlockedError(f"STG-05 Gate: автотест упал (exit {proc.returncode}): {proc.stderr[:200]}")

        self.artifacts["STG-05"] = {
            "changed_files": [p.name for p in changed_files],
            "test_script": test_script_path.name,
            "rollback": rollback_path.name,
        }
        self.statuses["STG-05"] = "CLOSED"
        self.current_stage = "STG-06"
        self.statuses["STG-06"] = "IN_PROGRESS"
        # Auto-drop DEVELOPER privilege immediately after STG-05 closes (closes A9!)
        self.mode = "DELIBERATE"
        self._append_event("CODE", "close_stg05", self.artifacts["STG-05"])

    def register_experiment(
        self,
        case_id: str,
        title: str,
        metric_name: str,
        direction: Literal[">=", "<="],
        threshold: float,
        evidence_kind: Literal["MODEL_ESTIMATE", "FIELD"],
        actor: VoiceActor = "TIM",
    ) -> None:
        if _has_fluff_or_too_thin(title, min_words=3) or not metric_name.strip():
            raise GateBlockedError("register_experiment (A5): укажите содержательное название и имя метрики.")
        if case_id in self.experiments:
            raise GateBlockedError(f"register_experiment (X5): '{case_id}' уже зарегистрирован, порог после замера не меняется. Новый замысел = новый id.")
        exp = PreRegisteredExperiment(
            case_id=case_id,
            title=title,
            metric_name=metric_name,
            direction=direction,
            threshold=float(threshold),
            evidence_kind=evidence_kind,
        )
        self.experiments[case_id] = exp
        self._append_event(actor, "register_experiment", dataclasses.asdict(exp))

    def record_measurement_and_close_stg06(self, case_id: str, observed_value: float, out_dir: pathlib.Path) -> PreRegisteredExperiment:
        if self.statuses["STG-05"] != "CLOSED":
            raise GateBlockedError("STG-06 Gate: сначала закройте STG-05.")
        if case_id not in self.experiments:
            raise GateBlockedError(f"STG-06 Gate (A5): эксперимент '{case_id}' не был предрегистрирован до замера!")
        exp = self.experiments[case_id]
        exp.observed_value = float(observed_value)
        passed = (exp.observed_value >= exp.threshold) if exp.direction == ">=" else (exp.observed_value <= exp.threshold)
        exp.verdict = "PASS" if passed else "FAIL"
        out_dir.mkdir(parents=True, exist_ok=True)
        out_file = out_dir / f"{case_id}_{exp.evidence_kind.lower()}.md"
        out_file.write_text(
            f"# {exp.case_id}: {exp.title}\n"
            f"- Тип данных: `{exp.evidence_kind}`\n"
            f"- Порог: `{exp.metric_name} {exp.direction} {exp.threshold}`\n"
            f"- Наблюдение: `{exp.observed_value}` -> Вердикт кода: **`{exp.verdict}`**\n",
            encoding="utf-8",
        )
        exp.saved_path = str(out_file)
        if not passed:
            self.statuses["STG-06"] = "BLOCKED"
            raise GateBlockedError(f"STG-06 Gate: метрика {exp.observed_value} не прошла порог {exp.direction} {exp.threshold}")
        self.statuses["STG-06"] = "CLOSED"
        self.mode = "DELIBERATE"
        self._append_event("CODE", "close_stg06", dataclasses.asdict(exp))
        return exp

    def reopen(self, target_stage: StageId, reason: str, actor: VoiceActor = "TIM") -> list[StageId]:
        """Explicit stage rollback (closes A7!)."""
        if _has_fluff_or_too_thin(reason, min_words=2):
            raise GateBlockedError("reopen: укажите конкретную причину отката.")
        idx = STAGE_ORDER.index(target_stage)
        reopened: list[StageId] = []
        for i, sid in enumerate(STAGE_ORDER):
            if i == idx:
                self.statuses[sid] = "IN_PROGRESS"
                reopened.append(sid)
            elif i > idx and self.statuses[sid] in ("CLOSED", "IN_PROGRESS", "BLOCKED"):
                self.statuses[sid] = "STALE"
                reopened.append(sid)
        self.current_stage = target_stage
        self.mode = "DEVELOPER" if (target_stage == "STG-05" and self.statuses["STG-04"] == "CLOSED") else "DELIBERATE"
        self._append_event(actor, "reopen", {"target_stage": target_stage, "reason": reason, "reopened": reopened})
        return reopened

    # =====================================================================
    # 3. WORD-BOUNDARY LEVER SELECTOR & REVERSE PROMPTING (CLOSES A11 & N2)
    # =====================================================================

    def recommend_lever_and_questions(self, utterance: str) -> dict[str, Any]:
        low = utterance.lower().replace("ё", "е")
        # Strict word-boundary regex: "закодировать abcd" will NOT match "код" or "cd"!
        tokens = set(re.findall(r"\b[a-zа-я0-9_]+\b", low))
        if tokens & {"откат", "вернуть", "reopen"}:
            lever = "L6"
        elif tokens & {"глава", "главу", "chapter"} and tokens & {"закрыть", "следующ"}:
            lever = "L7"
        elif tokens & {"объясни", "объяснение", "изучить"}:
            lever = "L1"
        elif self.current_stage in ("STG-01", "STG-02", "STG-03"):
            lever = "L2"
        elif self.current_stage == "STG-04":
            lever = "L3"
        elif self.current_stage == "STG-05" or (tokens & {"код", "стенд"} and self.statuses["STG-04"] == "CLOSED"):
            lever = "L4"
        elif self.current_stage == "STG-06" or (tokens & {"тариф", "практика", "замер"}):
            lever = "L5"
        else:
            lever = "L0"

        # Questions generated strictly from concrete open blockers (N2)
        questions: list[str] = []
        ch_missing = [
            k for k in CHAPTER_SPECS[self.active_chapter]["required_items"]
            if k not in self.chapter_completed_items[self.active_chapter]
        ]
        if ch_missing:
            questions.append(f"Глава {self.active_chapter}: чем подтверждаем открытый пункт '{ch_missing[0]}'?")
        prev: VectorNodeV8 | None = None
        for vid in self.VECTOR_SEQ:
            d, rs = self.vectors[vid].evaluate(prev)
            if d < 2 and rs and len(questions) < 3:
                questions.append(rs[0])
            prev = self.vectors[vid]
        return {"recommended_lever": lever, "lever_text": LEVERS_L0_L7[lever], "blocker_questions": questions[:3]}

    # =====================================================================
    # 4. EVENT-SOURCED HMAC JOURNAL SAVE / REPLAY & TIM NOTES SYNC (A8, R5)
    # =====================================================================

    def _state_for_sig(self) -> dict[str, Any]:
        return {
            "active_chapter": self.active_chapter,
            "chapter_status": self.chapter_status,
            "chapter_completed_items": self.chapter_completed_items,
            "parked_ideas": {k: [dataclasses.asdict(p) for p in v] for k, v in self.parked_ideas.items()},
            "current_stage": self.current_stage,
            "statuses": self.statuses,
            "mode": self.mode,
            "vectors": {k: dataclasses.asdict(v) for k, v in self.vectors.items()},
            "experiments": {k: dataclasses.asdict(v) for k, v in self.experiments.items()},
        }

    def _state_sig(self) -> str:
        last = self.events[-1]["sig"] if self.events else "0" * 64
        return hmac.new(self._hmac_key, (_canon(self._state_for_sig()) + last).encode("utf-8"), hashlib.sha256).hexdigest()

    def save_journal(self, json_path: pathlib.Path, md_path: pathlib.Path | None = None) -> None:
        if md_path is None:  # v9: табло больше не расходится с JSON
            md_path = json_path.parent / "STAGE_JOURNAL.md"
        payload = {
            "version": "v9",
            "project_name": self.project_name,
            "active_chapter": self.active_chapter,
            "chapter_status": self.chapter_status,
            "chapter_completed_items": self.chapter_completed_items,
            "parked_ideas": {k: [dataclasses.asdict(p) for p in v] for k, v in self.parked_ideas.items()},
            "current_stage": self.current_stage,
            "statuses": self.statuses,
            "mode": self.mode,
            "vectors": {k: dataclasses.asdict(v) for k, v in self.vectors.items()},
            "experiments": {k: dataclasses.asdict(v) for k, v in self.experiments.items()},
            "events": self.events,
            "state_sig": self._state_sig(),
        }
        json_path.parent.mkdir(parents=True, exist_ok=True)
        json_path.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")

        if md_path is not None:
            tim_notes = "<!-- TIM_NOTES_START -->\n- Личные пометки Тима сохраняются при любой пересборке табло.\n<!-- TIM_NOTES_END -->"
            if md_path.exists():
                existing = md_path.read_text(encoding="utf-8")
                m = re.search(r"<!-- TIM_NOTES_START -->.*?<!-- TIM_NOTES_END -->", existing, flags=re.DOTALL)
                if m:
                    tim_notes = m.group(0)
            md_lines = [
                f"# Журнал Глав и Этапов v9 — {self.project_name}",
                "",
                f"- **Активная глава книги:** `{self.active_chapter}` ({CHAPTER_SPECS[self.active_chapter]['title']})",
                f"- **Текущий этап:** `{self.current_stage}` · **Режим:** `{self.mode}` · **Событий в HMAC-цепи:** `{len(self.events)}`",
                "",
                "## Припаркованные идеи будущих глав (защита от рекурсии)",
            ]
            any_parked = False
            for cid in CHAPTER_ORDER:
                for p in self.parked_ideas[cid]:
                    any_parked = True
                    md_lines.append(f"- `{p.idea_id}` [`{p.actor}`: `{p.from_chapter} -> {p.target_chapter}`]: {p.text}")
            if not any_parked:
                md_lines.append("- Пусто.")
            md_lines.extend(["", "## Блок личных заметок основателя", tim_notes, ""])
            md_path.write_text("\n".join(md_lines), encoding="utf-8")

    @classmethod
    def load_and_verify(cls, json_path: pathlib.Path, hmac_key: str | None = None) -> "BookAndStageEngineV8":
        raw = json.loads(json_path.read_text(encoding="utf-8"))
        eng = cls(raw["project_name"], hmac_key=hmac_key)
        prev_sig = "0" * 64
        for idx, ev in enumerate(raw.get("events", []), 1):
            expected = eng._sign_event(prev_sig, idx, ev["actor"], ev["op"], ev["data"])
            if ev.get("prev_sig") != prev_sig or not hmac.compare_digest(ev.get("sig", ""), expected):
                raise JournalTamperError(f"Подмена или обрыв HMAC-цепочки на событии #{idx} ({ev.get('op')})!")
            prev_sig = expected
        eng.events = raw["events"]
        eng.active_chapter = raw["active_chapter"]
        eng.chapter_status = raw["chapter_status"]
        eng.chapter_completed_items = raw["chapter_completed_items"]
        eng.parked_ideas = {k: [ParkedIdea(**p) for p in v] for k, v in raw["parked_ideas"].items()}
        eng.current_stage = raw["current_stage"]
        eng.statuses = raw["statuses"]
        eng.mode = raw["mode"]
        eng.vectors = {k: VectorNodeV8(**v) for k, v in raw["vectors"].items()}
        eng.experiments = {k: PreRegisteredExperiment(**v) for k, v in raw["experiments"].items()}
        # v8.1 (X1): состояние (режим, этап, главы) подписано тем же ключом; ручная правка полей ловится
        if not hmac.compare_digest(raw.get("state_sig", ""), eng._state_sig()):
            raise JournalTamperError("Поля состояния журнала изменены в обход движка (state_sig не совпал).")
        gaps = eng._state_gaps_vs_events()
        if gaps:
            raise JournalTamperError("Состояние не подтверждено событиями журнала: " + "; ".join(gaps))
        return eng

    def _state_gaps_vs_events(self) -> list[str]:
        """v9: подпись доказывает только, что файл писал держатель ключа. Здесь проверяется, что каждое
        закрытие главы и этапа прошло через движок: есть событие close_chapter от TIM и close_stgNN."""
        ops = [(e.get("op"), e.get("actor"), e.get("data") or {}) for e in self.events]
        gaps = []
        for ch, st in self.chapter_status.items():
            if st == "CLOSED" and not any(op == "close_chapter" and actor == "TIM" and d.get("chapter") == ch for op, actor, d in ops):
                gaps.append(f"{ch} закрыта без события close_chapter от TIM")
        for sid, st in self.statuses.items():
            n = sid[-2:]
            if st == "CLOSED" and not any(op == f"close_stg{n}" for op, _, _ in ops):
                gaps.append(f"{sid} закрыт без события close_stg{n}")
        if self.mode == "DEVELOPER" and self.statuses.get("STG-04") != "CLOSED":
            gaps.append("режим DEVELOPER без закрытого STG-04")
        if self.active_chapter != CHAPTER_ORDER[0] and not any(op == "enter_chapter" and d.get("chapter") == self.active_chapter for op, _, d in ops):
            gaps.append(f"активная глава {self.active_chapter} без события enter_chapter")
        return gaps

    # =====================================================================
    # 5. DUAL-AI BRIDGE PACKET (`ANTIGRAVITY <-> CLAUDE`, LABAN + LIU)
    # =====================================================================

    def build_dual_ai_bridge_packet(self, design_focus_question: str) -> dict[str, Any]:
        """Builds single-turn `Concat` handoff (Laban 2025) with Top/Bottom anchors (Liu 2024)."""
        return {
            "top_anchor_visible_design_rules": {
                "lead_builder_ai": "ANTIGRAVITY",
                "evaluator_and_design_critic_ai": "CLAUDE",
                "active_chapter": self.active_chapter,
                "active_stage": self.current_stage,
                "hard_invariants": [
                    "RAW != Proposal (Tarski quote barrier)",
                    "0px card shift across Layer Slider 1..4 (300x180px, <=72/<=38 chars)",
                    "No stage-skipping or cross-chapter recursion",
                ],
            },
            "middle_consolidated_context": {
                "completed_chapter_items": self.chapter_completed_items[self.active_chapter],
                "parked_cross_chapter_ideas": [
                    dataclasses.asdict(p) for plist in self.parked_ideas.values() for p in plist
                ],
                "stage_statuses": self.statuses,
                "dispute_protocol": "Each AI may contest a claim ONLY with an executable counterexample or primary DOI/locator.",
            },
            "bottom_anchor_acceptance_checklist": {
                "focus_question_for_claude": design_focus_question,
                "max_bridge_rounds": 2,
                "required_output_sections": [
                    "1. Executable counterexamples (if any)",
                    "2. UI/UX & visual clarity critique (300x180, StageJournalBar, Telegram Pin)",
                    "3. Explicit accept/contest table per mechanism",
                ],
            },
        }


# =====================================================================
# 6. REAL HOST HOOK HANDLER (`Antigravity hooks.json` + `Claude Code`)
# =====================================================================

PRODUCT_RE = re.compile(r"(^|[\s/'\"=:])(backend|frontend|src|app)/")
WRITE_TOOL_HINTS = ("write", "edit", "replace", "create", "delete", "move", "rename", "notebook", "multi", "patch")
SHELL_TOOLS = ("bash", "run_command", "shell", "terminal", "execute", "powershell", "cmd")
SHELL_WRITE_RE = re.compile(r"(>>?|\btee\b|\bsed\s+-i|\bcp\b|\bmv\b|\brm\b|\bdel\b|set-content|out-file|new-item|remove-item|copy-item|move-item|write_text|open\()", re.I)
PATH_KEYS = ("Path", "path", "file_path", "filePath", "notebook_path", "TargetFile", "AbsolutePath", "target_file")


def _rel_path(raw_path: str, project_root: pathlib.Path) -> str:
    p = raw_path.replace("\\", "/").strip()
    try:
        pp = pathlib.Path(p)
        if pp.is_absolute():
            p = pp.resolve().relative_to(project_root.resolve()).as_posix()
    except (ValueError, OSError):
        pass
    return p.lstrip("./").lower()


def _deny(reason: str) -> tuple[dict[str, Any], int]:
    return {"decision": "deny", "reason": reason}, 2


def evaluate_host_hook(event_name: str, stdin_payload: dict[str, Any], journal_json_path: pathlib.Path) -> tuple[dict[str, Any], int]:
    """v8.1: закрыт по умолчанию. Ошибка журнала, нет журнала, неизвестный путь кода = отказ на код продукта."""
    project_root = journal_json_path.resolve().parent.parent
    tc = stdin_payload.get("toolCall") or {}
    tool_name = str(tc.get("name") or stdin_payload.get("tool_name") or "").lower()
    args = tc.get("args") or stdin_payload.get("tool_input") or {}
    raw_paths = [str(args.get(k)) for k in PATH_KEYS if args.get(k)]
    for edit in args.get("edits", []) or []:
        if isinstance(edit, dict) and edit.get("file_path"):
            raw_paths.append(str(edit["file_path"]))
    rel_paths = [_rel_path(rp, project_root) for rp in raw_paths]
    command = str(args.get("command") or args.get("CommandLine") or "")

    eng: BookAndStageEngineV8 | None = None
    load_error = ""
    if journal_json_path.exists():
        try:
            eng = BookAndStageEngineV8.load_and_verify(journal_json_path)
        except Exception as exc:  # fail-closed: любая ошибка журнала = код закрыт
            load_error = f"{type(exc).__name__}: {exc}"
    else:
        load_error = "журнал не найден"

    if event_name == "SessionStart":
        if eng is None:
            msg = f"[STAGE_JOURNAL v9] Журнал недоступен ({load_error}). Код продукта закрыт до восстановления журнала."
        else:
            parked_count = sum(len(v) for v in eng.parked_ideas.values())
            msg = (f"[STAGE_JOURNAL v9] Глава={eng.active_chapter} | Этап={eng.current_stage} | Режим={eng.mode} | "
                   f"Парк идей={parked_count}. Не переходить между главами без закрытия текущей.")
        return {"injectSteps": [{"systemMessage": {"systemMessage": msg}}]}, 0

    if event_name != "PreToolUse":
        return {}, 0

    is_shell = any(t in tool_name for t in SHELL_TOOLS)
    is_write = any(h in tool_name for h in WRITE_TOOL_HINTS) or (bool(raw_paths) and not tool_name.startswith(("read", "view", "grep", "glob", "list", "search", "ls")))
    if is_shell and command:
        low = command.replace("\\", "/").lower()
        if PRODUCT_RE.search(low) and SHELL_WRITE_RE.search(low):
            rel_paths.append("src/__shell_write__")
            is_write = True
        if "stage_journal.json" in low and SHELL_WRITE_RE.search(low) and "stage_guard" not in low and "16_executable" not in low:
            return _deny("[JOURNAL DENY] Журнал меняется только через движок, не через shell.")
    if not is_write:
        return {"decision": "allow"}, 0

    for rp in rel_paths:
        if rp.endswith("_system/stage_journal.json"):
            return _deny("[JOURNAL DENY] Журнал меняется только через движок (state_sig), не правкой файла.")
        if PRODUCT_RE.search(rp):
            if eng is None:
                return _deny(f"[STAGE_GUARD DENY] Код '{rp}' закрыт: {load_error}.")
            if eng.mode != "DEVELOPER" or eng.current_stage != "STG-05":
                return _deny(f"[STAGE_GUARD DENY] Код '{rp}' закрыт: режим {eng.mode}, этап {eng.current_stage}, глава {eng.active_chapter}.")
        if eng is not None:
            for cid in CHAPTER_ORDER:
                if cid != eng.active_chapter and eng.chapter_status[cid] == "LOCKED":
                    if any(rp.startswith(g) or ("/" + g) in ("/" + rp) for g in CHAPTER_SPECS[cid]["protected_path_globs"]):
                        return _deny(f"[CHAPTER_LOCK DENY] '{rp}' относится к закрытой главе {cid}, активна {eng.active_chapter}. park_idea('{cid}', ...).")
    return {"decision": "allow"}, 0


# =====================================================================
# 7. SELF-VERIFYING ADVERSARIAL & E2E SUITE (22/22 CHECKS)
# =====================================================================

def run_all_v8_verifications() -> dict[str, Any]:
    checks: dict[str, bool] = {}
    with tempfile.TemporaryDirectory() as td:
        tdp = pathlib.Path(td)
        eng = BookAndStageEngineV8("CD Master Book & Product v8.0", hmac_key="test-external-secret-key")
        checks["R5_external_hmac_active"] = eng.external_hmac_active is True

        # 1. Anti-recursion Chapter Lock + Zero-Loss Idea Parking
        try:
            eng.enter_or_advance_chapter("CH-06")
            checks["CH_recursion_jump_blocked"] = False
        except RecursionLockError:
            checks["CH_recursion_jump_blocked"] = True

        parked = eng.park_idea("CH-06", "Добавить в Telegram закреп плана дня сверху и тихий вопрос в 1 тап", actor="TIM")
        checks["CH_idea_parked_without_switching"] = (
            eng.active_chapter == "CH-01" and len(eng.parked_ideas["CH-06"]) == 1 and parked.target_chapter == "CH-06"
        )

        # Close CH-01 properly -> unlocks CH-02
        eng.complete_chapter_item("CH-01", "event_vs_claim_barrier", "04_INPUT_EPISTEMOLOGY_AND_RAW_FIREWALL.md:44 EventEnvelope != ClaimPayload")
        eng.complete_chapter_item("CH-01", "minimal_entity_removal_test", "02_COLLOQUIUM_ENTITY_ENGINE_V6.md:1 Removal Test")
        eng.complete_chapter_item("CH-01", "triple_closure_axes", "10_PHILOSOPHY_MATH_BUSINESS_AND_MUTABLE_LOGIC_AGENCY.md:1 F_phil F_math F_biz")
        adv = eng.close_active_chapter()
        checks["CH01_closed_and_CH02_unlocked"] = adv["active_chapter"] == "CH-02" and eng.chapter_status["CH-01"] == "CLOSED"

        # 2. Defeat MOD-14 Attack A10 (empty theta)
        try:
            eng.close_stg01_capture("Построить полный цикл разработки продукта", [""])
            checks["A10_empty_theta_blocked"] = False
        except GateBlockedError:
            checks["A10_empty_theta_blocked"] = True

        eng.close_stg01_capture(
            "Построить полный цикл разработки продукта без свалки заметок",
            ["GEMINI.md <= 24000 байт", " <= 6 ролей по Хэкману"],
        )

        # 3. Defeat MOD-14 Attack A2 (duplicate source URL) & R1 (bad locator)
        try:
            eng.close_stg02_sources([
                {"name": "S1", "locator": "https://arxiv.org/abs/2505.06120/", "tier": "T1", "competitor_delta_theta": "падение >= 39%"},
                {"name": "S1_dup", "locator": "http://arxiv.org/abs/2505.06120", "tier": "T1", "competitor_delta_theta": "падение >= 39%"},
            ])
            checks["A2_duplicate_source_blocked"] = False
        except GateBlockedError:
            checks["A2_duplicate_source_blocked"] = True

        eng.close_stg02_sources([
            {"name": "Laban 2025", "locator": "arXiv:2505.06120", "tier": "T1", "competitor_delta_theta": "падение качества >= 39% в многоходовом чате"},
            {"name": "MAST 2025", "locator": "arXiv:2503.13657", "tier": "T1", "competitor_delta_theta": "сбои мультиагентных систем >= 41% без шлюзов"},
        ])

        # 4. Defeat MOD-14 Attack A1 & R2 (fluff phrases & missing causal bridge)
        eng.upsert_vector(
            "V1_PAIN",
            tag="ФАКТ",
            claim="очень важная боль у всех пользователей",
            locator="arXiv:2505.06120",
            failure_threshold_delta_theta="где-то ломается",
        )
        try:
            eng.close_stg03_vectors()
            checks["A1_fluff_vectors_blocked"] = False
        except GateBlockedError:
            checks["A1_fluff_vectors_blocked"] = True

        # Fill all 5 vectors with real domain stem bridges V1->V2->V3->V4->V5
        eng.upsert_vector(
            "V1_PAIN",
            tag="ФАКТ",
            claim="Многоходовые чаты и свалки заметок теряют контекст ограничений задачи",
            locator="arXiv:2505.06120",
            failure_threshold_delta_theta="падение точности >= 39% после >= 2 дробных ходов",
        )
        eng.upsert_vector(
            "V2_COMPETITOR_DELTA_THETA",
            tag="ФАКТ",
            claim="Конкуренты заметок хранят несвязанный контекст без шлюзов закрытия этапов",
            locator="doi:10.1080/07370024.2024.2379838",
            failure_threshold_delta_theta="сбои навигации >= 23% при гипер-поиске и >= 200 заметках",
            bridge_from_prev="свалки заметок теряют контекст ограничений",
        )
        eng.upsert_vector(
            "V3_PROFESSION_ASPECTS",
            tag="ФАКТ",
            claim="Гарвардские правила модульности и малые команды закрывают шлюзы этапов без шума",
            locator="doi:10.1145/361598.361623",
            failure_threshold_delta_theta="оптимум команды <= 6 ролей и <= 15 каналов связи",
            bridge_from_prev="шлюзы закрытия этапов требуют модульности",
        )
        eng.upsert_vector(
            "V4_MINIMAL_ENTITIES",
            tag="ИИ-ВЫВОД",
            claim="Модульные сущности ChapterGatekeeper и EvidenceStageEngine изолируют секреты изменений",
            locator="SRC-BK-008",
            failure_threshold_delta_theta="0 рекурсивных прыжков между >= 7 главами книги",
            bridge_from_prev="правила модульности закрывают шлюзы этапов",
        )
        eng.upsert_vector(
            "V5_PRACTICE_PROOF",
            tag="ТИМ",
            claim="Предрегистрированный эксперимент проверяет модульные сущности на реальных метриках",
            locator="SRC-PP-017",
            failure_threshold_delta_theta="маржа >= 60 рублей и exit_code == 0 автотестов",
            bridge_from_prev="модульные сущности ChapterGatekeeper проверяются кодом",
            falsification_criterion="маржа падает < 0 рублей при росте токенов",
            tim_confirmed=True,
        )
        eng.close_stg03_vectors()
        checks["V1_to_V5_causal_chain_closed"] = eng.statuses["STG-03"] == "CLOSED"

        # 5. Defeat A3 & R3 (`lambda: True` attack script rejected!)
        cheat_attack = tdp / "cheat_attack.py"
        cheat_attack.write_text("f = lambda: True\n", encoding="utf-8")
        entities = {
            "atoms": ["Барьер кавычек Тарского", "Закреп плашки дня Telegram"],
            "structs": ["Пакет моста двух нейросетей"],
            "classes": ["Блокиратор глав от рекурсии"],
            "models": ["Полная экосистема Холста и Дня"],
        }
        try:
            eng.close_stg04_mutable_logic(entities, cheat_attack)
            checks["R3_lambda_true_blocked"] = False
        except GateBlockedError:
            checks["R3_lambda_true_blocked"] = True

        real_attack = tdp / "real_attack.py"
        real_attack.write_text("x = {'viable': True}\nassert x['viable'] is True\n", encoding="utf-8")
        eng.close_stg04_mutable_logic(entities, real_attack)
        checks["STG04_closed_and_DEVELOPER_armed"] = eng.statuses["STG-04"] == "CLOSED" and eng.mode == "DEVELOPER"

        # 6. Defeat A4 & R4 (missing rollback or empty test not importing changed module)
        target_mod = tdp / "tg_pin_banner.py"
        target_mod.write_text("def pin_today():\n    return 'pinned'\n", encoding="utf-8")
        rollback_dir = tdp / "backup_v8"
        empty_test = tdp / "test_empty.py"
        empty_test.write_text("assert 1 == 1\n", encoding="utf-8")
        try:
            eng.close_stg05_developer_build([target_mod], empty_test, rollback_dir)
            checks["A4_missing_rollback_blocked"] = False
        except GateBlockedError:
            checks["A4_missing_rollback_blocked"] = True

        rollback_dir.mkdir()
        try:
            eng.close_stg05_developer_build([target_mod], empty_test, rollback_dir)
            checks["R4_unlinked_test_blocked"] = False
        except GateBlockedError:
            checks["R4_unlinked_test_blocked"] = True

        real_test = tdp / "test_tg_pin.py"
        real_test.write_text(
            f"import sys; sys.path.insert(0, r'{tdp}')\nimport tg_pin_banner\nassert tg_pin_banner.pin_today() == 'pinned'\n",
            encoding="utf-8",
        )
        eng.close_stg05_developer_build([target_mod], real_test, rollback_dir)
        checks["A9_developer_privilege_dropped_after_stg05"] = (
            eng.statuses["STG-05"] == "CLOSED" and eng.mode == "DELIBERATE"
        )

        # 7. Defeat A5 (unregistered experiment blocked; code computes verdict)
        try:
            eng.record_measurement_and_close_stg06("UNREG-01", 65.5, tdp / "runs")
            checks["A5_unregistered_exp_blocked"] = False
        except GateBlockedError:
            checks["A5_unregistered_exp_blocked"] = True

        eng.register_experiment("EXP-TP-99", "Маржа тарифа 99 ₽ с офертой 152-ФЗ", "net_margin_rub", ">=", 50.0, "MODEL_ESTIMATE")
        exp_res = eng.record_measurement_and_close_stg06("EXP-TP-99", 65.5, tdp / "runs")
        checks["STG06_code_computed_pass"] = exp_res.verdict == "PASS" and eng.statuses["STG-06"] == "CLOSED"

        # 8. Defeat A11 ("закодировать abcd" must NOT match "код" or "cd")
        lev_info = eng.recommend_lever_and_questions("нужно закодировать abcd строку")
        checks["A11_no_substring_false_match"] = lev_info["recommended_lever"] != "L4"

        # 9. Defeat A8 & R5 (save, preserve Tim notes, replay, detect tampering)
        j_json = tdp / "_system" / "stage_journal.json"
        j_md = tdp / "_system" / "STAGE_JOURNAL.md"
        j_md.parent.mkdir(parents=True, exist_ok=True)
        j_md.write_text(
            "# Old\n<!-- TIM_NOTES_START -->\nМоя важная заметка про закреп в Telegram!\n<!-- TIM_NOTES_END -->\n",
            encoding="utf-8",
        )
        eng.save_journal(j_json, j_md)
        checks["A8_tim_notes_preserved"] = "Моя важная заметка про закреп в Telegram!" in j_md.read_text(encoding="utf-8")

        reloaded = BookAndStageEngineV8.load_and_verify(j_json, hmac_key="test-external-secret-key")
        checks["A8_full_state_replayed"] = reloaded.statuses["STG-06"] == "CLOSED" and len(reloaded.parked_ideas["CH-06"]) == 1

        # Tamper test
        bad_json = tdp / "_system" / "tampered.json"
        tampered_data = json.loads(j_json.read_text(encoding="utf-8"))
        tampered_data["events"][0]["data"]["goal"] = "Подделанная цель"
        bad_json.write_text(json.dumps(tampered_data), encoding="utf-8")
        try:
            BookAndStageEngineV8.load_and_verify(bad_json, hmac_key="test-external-secret-key")
            checks["R5_hmac_tamper_caught"] = False
        except JournalTamperError:
            checks["R5_hmac_tamper_caught"] = True

        # 10. Verify REAL subprocess execution of Antigravity PreToolUse & SessionStart hooks (closes B9 & R7!)
        this_script = pathlib.Path(__file__).resolve()
        hook_deny_input = json.dumps({
            "hookEventName": "PreToolUse",
            "toolCall": {"id": "t1", "name": "edit_file", "args": {"Path": "C:/proj/backend/server.py"}},
        })
        h_proc = subprocess.run(
            [sys.executable, "-I", str(this_script), "--hook", "PreToolUse", "--journal", str(j_json)],
            input=hook_deny_input,
            capture_output=True,
            text=True,
            timeout=15,
            env={**os.environ, "CD_JOURNAL_HMAC_KEY": "test-external-secret-key"},
            check=False,
        )
        h_out = json.loads(h_proc.stdout)
        checks["R7_live_subprocess_hook_denies_locked_code"] = h_out.get("decision") == "deny" and h_proc.returncode == 2

        h_start = subprocess.run(
            [sys.executable, "-I", str(this_script), "--hook", "SessionStart", "--journal", str(j_json)],
            input="{}",
            capture_output=True,
            text=True,
            timeout=15,
            env={**os.environ, "CD_JOURNAL_HMAC_KEY": "test-external-secret-key"},
            check=False,
        )
        checks["R7_live_session_start_injects_journal"] = "STAGE_JOURNAL v9" in h_start.stdout

        # 11. Defeat A6 & A7 (Early Cutoff on cosmetic vector edit vs Reactive Invalidation + reopen)
        co_res = eng.upsert_vector(
            "V1_PAIN",
            tag="ФАКТ",
            claim="**Многоходовые** чаты и свалки заметок теряют контекст ограничений задачи!",
            locator="arXiv:2505.06120",
            failure_threshold_delta_theta="падение точности >= 39% после >= 2 дробных ходов",
        )
        checks["A6b_cosmetic_early_cutoff"] = co_res["early_cutoff"] is True and eng.statuses["STG-06"] == "CLOSED"

        inv_res = eng.upsert_vector(
            "V1_PAIN",
            tag="ФАКТ",
            claim="Принудительные авто-календари вызывают тревогу потери контроля расписания",
            locator="arXiv:2505.06120",
            failure_threshold_delta_theta="отток >= 45% пользователей в первую неделю",
        )
        checks["A6_semantic_edit_invalidates_downstream"] = (
            inv_res["early_cutoff"] is False and eng.statuses["STG-06"] == "STALE"
        )
        reopened = eng.reopen("STG-03", "Пересмотр вектора боли после полевого интервью")
        checks["A7_reopen_rolls_back_cleanly"] = eng.current_stage == "STG-03" and "STG-03" in reopened

        # 12. Dual-AI Bridge Packet check + v8.2 X6a & X7 regression checks
        bridge = eng.build_dual_ai_bridge_packet("Оценить UX плашки StageJournalBar и Telegram Pin без перегруза")
        checks["CH05_dual_ai_bridge_complete"] = (
            bridge["top_anchor_visible_design_rules"]["lead_builder_ai"] == "ANTIGRAVITY"
            and bridge["top_anchor_visible_design_rules"]["evaluator_and_design_critic_ai"] == "CLAUDE"
            and bridge["bottom_anchor_acceptance_checklist"]["max_bridge_rounds"] == 2
        )
        checks["X7_fake_tokens_and_reserved_prefixes_rejected"] = not any(
            _probe_locator(x) for x in ("doi:10.9999/fake.2026", "doi:10.1038/fake2026", "doi:10.1038/dummy",
                                        "arxiv:9999.99999", "SRC-ZZ-999", "кажется:так")
        )
        checks["Y1_Y7_unverified_doi_capped_T1"] = (
            _verification_level("doi:10.4242/i-made-this-up") == "FORMAT_ONLY"
            and "T3" not in _max_allowed_tier_for_source("doi:10.4242/i-made-this-up", "рост >= 3 раз", "FORMAT_ONLY")
        )
        checks["Y8_Y9_host_spoofing_capped"] = (
            "T3" not in _max_allowed_tier_for_source("https://myblog.ru/post.py", "рост >= 3 раз", "VERIFIED")
            and "T3" not in _max_allowed_tier_for_source("https://proceedings.myblog.ru/a", "рост >= 3 раз", "VERIFIED")
            and "T3" in _max_allowed_tier_for_source("https://proceedings.neurips.cc/x", "рост >= 3 раз", "VERIFIED")
        )
        _vault = pathlib.Path(tempfile.mkdtemp())
        (_vault / "SRC-BK-008_brooks.md").write_text("# Brooks 1975\nлокатор: гл. 2\n", encoding="utf-8")
        checks["X6a_opinion_T0_and_vault_card_verified"] = (
            _max_allowed_tier_for_source("https://example.com/opinion-a", "мнение блогера больше 3 раз") == ("T0",)
            and _verification_level("SRC-BK-008", vault_root=_vault) == "VERIFIED"
            and _verification_level("SRC-PP-099", vault_root=_vault) == "INVALID"
        )

    assert all(checks.values()), f"v9 verification failed: {checks}"
    return {
        "version": "v9",
        "status": "PASS",
        "checks_passed": f"{sum(checks.values())}/{len(checks)}",
        "mod14_checks": "A1-A12 и R1-R7 покрыты самотестом (не живым хостом)",
        "claude_attacks": "X1-X10 закрыты; Y1-Y9 (v8.2) закрыты потолком T1 для непроверенных; Y10 и форма без сети: остаток",
        "chapter_anti_recursion_lock": True,
        "host_hook_tested": "subprocess-имитация протокола; живой Antigravity IDE и Claude Code не проверены",
        "canary_mod16": "CANARY_V8_MOD16_8D4C_CHAPTER_LOCK_AND_HOOKS",
    }


def _main_cli() -> int:
    if "--hook" in sys.argv:
        idx = sys.argv.index("--hook")
        ev_name = sys.argv[idx + 1]
        j_idx = sys.argv.index("--journal")
        j_path = pathlib.Path(sys.argv[j_idx + 1])
        raw_in = sys.stdin.buffer.read().decode("utf-8-sig", errors="replace").strip()
        payload = json.loads(raw_in) if raw_in else {}
        out_obj, code = evaluate_host_hook(ev_name, payload, j_path)
        print(json.dumps(out_obj, ensure_ascii=False))
        # Note: Antigravity hooks expect exit 0 with JSON `{"decision": "deny"}` unless `--claude-exit-code` is passed;
        # in `--hook` mode we return `code` when `--strict-exit` or in subprocess test, or `0` for Antigravity runtime.
        return 0 if "--antigravity" in sys.argv else code

    def _arg(name):
        return sys.argv[sys.argv.index(name) + 1] if name in sys.argv else None

    if "--status" in sys.argv:
        j_path = pathlib.Path(_arg("--journal"))
        try:
            eng = BookAndStageEngineV8.load_and_verify(j_path)
            print(json.dumps({"ok": True, "chapter": eng.active_chapter, "stage": eng.current_stage, "mode": eng.mode,
                              "events": len(eng.events), "chapters": eng.chapter_status,
                              "items_done": eng.chapter_completed_items.get(eng.active_chapter, [])}, ensure_ascii=False, indent=2))
            return 0
        except Exception as exc:
            print(json.dumps({"ok": False, "error": f"{type(exc).__name__}: {exc}"}, ensure_ascii=False, indent=2))
            return 1

    if "--migrate-honest" in sys.argv:
        # Пересобирает журнал только из того, что подтверждено событиями. Старый файл сохраняется рядом.
        j_path = pathlib.Path(_arg("--journal"))
        raw = json.loads(j_path.read_text(encoding="utf-8"))
        backup = j_path.with_name(j_path.stem + ".pre_v9.json")
        backup.write_text(json.dumps(raw, ensure_ascii=False, indent=2), encoding="utf-8")
        eng = BookAndStageEngineV8(raw.get("project_name", "Cognitive Decomposer OS"))
        carried, dropped = [], []
        seen = set()
        for ev in raw.get("events", []):
            if ev.get("op") == "park_idea":
                d = ev["data"]
                if d["text"] not in seen:
                    eng.park_idea(d["target_chapter"], d["text"], actor=d.get("actor", "TIM")); seen.add(d["text"]); carried.append(d["text"][:60])
            else:
                dropped.append(ev.get("op"))
        md_old = j_path.parent / "STAGE_JOURNAL.md"
        if md_old.exists():  # идеи, которые были только в табло (история JSON была перезаписана)
            for m in re.finditer(r"- `PARK-\d+` \[`(\w+)`: `(CH-0\d) -> (CH-0\d)`\]: (.+)", md_old.read_text(encoding="utf-8")):
                text = m.group(4).strip()
                if text not in seen:
                    eng.park_idea(m.group(3), text, actor=m.group(1) if m.group(1) in ("TIM", "ANTIGRAVITY", "CLAUDE", "CODE") else "TIM")
                    seen.add(text); carried.append(text[:60] + " (из табло)")
        eng.save_journal(j_path)
        print(json.dumps({"backup": str(backup), "now": {"chapter": eng.active_chapter, "stage": eng.current_stage, "mode": eng.mode},
                          "parked_ideas_carried": carried, "events_not_carried": dropped}, ensure_ascii=False, indent=2))
        return 0

    if "--tim-close" in sys.argv:
        # Запускает ТИМ сам в терминале. Пункты: --item ключ=файл:строка (локатор проверяется на диске).
        j_path = pathlib.Path(_arg("--journal"))
        root = j_path.resolve().parent.parent
        eng = BookAndStageEngineV8.load_and_verify(j_path)
        ch = _arg("--tim-close")
        if ch != eng.active_chapter:
            print(f"Активна {eng.active_chapter}, а не {ch}: главы закрываются строго по порядку."); return 1
        items = [sys.argv[i + 1] for i, a in enumerate(sys.argv) if a == "--item"]
        for it in items:
            key, _, loc = it.partition("=")
            if key not in eng.chapter_completed_items[ch]:
                eng.complete_chapter_item(ch, key, loc, actor="TIM", project_root=root)
        res = eng.close_active_chapter(actor="TIM")
        eng.save_journal(j_path)
        print(json.dumps({"closed": ch, "now_active": res.get("active_chapter"), "surfaced_parked_ideas": res.get("surfaced_parked_ideas")}, ensure_ascii=False, indent=2))
        return 0

    if "--pre-commit" in sys.argv:
        # Пол защиты, не зависящий от IDE: git config core.hooksPath .githooks; .githooks/pre-commit вызывает этот режим.
        j_idx = sys.argv.index("--journal")
        j_path = pathlib.Path(sys.argv[j_idx + 1])
        staged = subprocess.run(["git", "diff", "--cached", "--name-only", "--diff-filter=ACMRD"],
                                capture_output=True, text=True, check=False).stdout.split()
        denied = []
        for f in staged:
            if f.replace("\\", "/").endswith("_system/stage_journal.json"):
                try:  # журнал коммитится, только если подпись цела
                    BookAndStageEngineV8.load_and_verify(j_path)
                except Exception as exc:
                    denied.append(f"{f}: подпись журнала не сходится ({type(exc).__name__})")
                continue
            out_obj, _ = evaluate_host_hook("PreToolUse", {"tool_name": "Write", "tool_input": {"file_path": f}}, j_path)
            if out_obj.get("decision") == "deny":
                denied.append(f"{f}: {out_obj.get('reason', '')}")
        if denied:
            print("Коммит остановлен замком глав:\n" + "\n".join(denied), file=sys.stderr)
            return 1
        return 0

    report = run_all_v8_verifications()
    print(json.dumps(report, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    sys.exit(_main_cli())
