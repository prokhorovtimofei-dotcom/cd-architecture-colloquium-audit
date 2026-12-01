#!/usr/bin/env python3
"""13_EXECUTABLE_PROMPTING_PIPELINE_AND_STAGE_JOURNAL.py (v7.3)
Zero-dependency (Python 3.10+ stdlib) executable proof for MOD-12:
1. `ModeRouter` (3 strict modes: EXPLAIN | DELIBERATE | DEVELOPER) with hard code-mutation locks.
2. `VectorDeepener` ('Векторный углубитель информации'): 5 orthogonal vectors (V1..V5) with depth 0..3
   and anti-junk hygiene — blocks progress until competitor failure threshold Delta-theta & minimal entities exist.
3. `ReversePromptForge`: turns a 1-2 line founder thought into explicit missing parameters theta + Lever choices L0..L5.
4. `StagePipelineEngine` ('Механика обдумывания на уровне кода', STG-01..STG-06): binds sleeping profession
   handlers ONLY to their stage, blocks stage-skipping (`GateBlockedError`), records `PracticeRun` cases
   (e.g. Obsidian vs CD Stage-Closure, Time Planner 290 vs 99 RUB), and renders `STAGE_JOURNAL.md`.

Run directly:
    PYTHONHASHSEED=0 python -I 13_EXECUTABLE_PROMPTING_PIPELINE_AND_STAGE_JOURNAL.py

Control Phrase MOD-13: CANARY_V7_MOD13_4B8D_EXECUTABLE_STAGE_PIPELINE
"""
from __future__ import annotations

import dataclasses
import json
import pathlib
import re
import sys
from typing import Any, Literal

WorkMode = Literal["EXPLAIN", "DELIBERATE", "DEVELOPER"]
StageId = Literal["STG-01", "STG-02", "STG-03", "STG-04", "STG-05", "STG-06"]
StageStatus = Literal["OPEN", "IN_PROGRESS", "BLOCKED", "CLOSED"]
VectorId = Literal[
    "V1_PAIN",
    "V2_COMPETITOR_DELTA_THETA",
    "V3_PROFESSION_ASPECTS",
    "V4_MINIMAL_ENTITIES",
    "V5_PRACTICE_PROOF",
]

STAGE_ORDER: tuple[StageId, ...] = ("STG-01", "STG-02", "STG-03", "STG-04", "STG-05", "STG-06")

STAGE_META: dict[StageId, dict[str, Any]] = {
    "STG-01": {
        "title": "Захват мысли и Обратный Промптинг",
        "mode": "DELIBERATE",
        "active_handlers": ["01_reverse-prompt-forge"],
        "output_folder": "_system/STAGE_JOURNAL.md",
    },
    "STG-02": {
        "title": "Разведка конкурентов, боли и первоисточников",
        "mode": "DELIBERATE",
        "active_handlers": ["02_evidence-scout"],
        "output_folder": "knowledge_vault/",
    },
    "STG-03": {
        "title": "Векторное углубление и забор аспектов профессий",
        "mode": "DELIBERATE",
        "active_handlers": ["03_ontology-math-architect", "04_psychology-ux-closure", "05_econ-legal-gate"],
        "output_folder": "workspace/02_vector_maps/",
    },
    "STG-04": {
        "title": "Сборка Меняемой Логики и Краш-тест контрпримером",
        "mode": "DELIBERATE",
        "active_handlers": ["03_ontology-math-architect", "07_red-team-falsifier"],
        "output_folder": "workspace/03_mutable_models/",
    },
    "STG-05": {
        "title": "Режим Разработчика: перенос в код и автотесты",
        "mode": "DEVELOPER",
        "active_handlers": ["06_systems-code-builder"],
        "output_folder": "workspace/04_product_specs/",
    },
    "STG-06": {
        "title": "Практический полигон (версии, тарифы, замеры) и Закрытие",
        "mode": "DEVELOPER",
        "active_handlers": ["07_red-team-falsifier"],
        "output_folder": "workspace/05_practice_runs/",
    },
}

ALL_PROFESSION_SKILLS: tuple[str, ...] = (
    "01_reverse-prompt-forge",
    "02_evidence-scout",
    "03_ontology-math-architect",
    "04_psychology-ux-closure",
    "05_econ-legal-gate",
    "06_systems-code-builder",
    "07_red-team-falsifier",
)

PROMPT_LEVERS: dict[str, dict[str, str]] = {
    "L0": {
        "name": "Подхват Журнала (Старт нового чата)",
        "mode": "DELIBERATE",
        "template": "[РЫЧАГ L0 · ПОДХВАТ ЖУРНАЛА] Прочитай _system/STAGE_JOURNAL.md, покажи текущий этап, открытые блогеры и 2-3 рычага следующего шага.",
    },
    "L1": {
        "name": "Режим Объяснения и Забора Профессии",
        "mode": "EXPLAIN",
        "template": "[РЫЧАГ L1 · РЕЖИМ: ОБЪЯСНЕНИЕ] Разбери тему до минимальных сущностей по Лестнице Стен без правки кода продукта и сохрани выжимку в knowledge_vault/.",
    },
    "L2": {
        "name": "Векторный Углубитель (V1..V5)",
        "mode": "DELIBERATE",
        "template": "[РЫЧАГ L2 · РЕЖИМ: ОБДУМЫВАНИЕ · УГЛУБИТЕЛЬ] Разложи идею и конкурентов по векторам V1..V5, подсвети незакрытые дыры и задай 1-3 параметра theta.",
    },
    "L3": {
        "name": "Сборка Меняемой Логики (Атом -> struct -> Класс -> Модель)",
        "mode": "DELIBERATE",
        "template": "[РЫЧАГ L3 · СБОРКА СУЩНОСТЕЙ] Собери граф меняемой логики, проверь контрпримером Delta-theta и закрой шлюз STG-04.",
    },
    "L4": {
        "name": "Режим Разработчика (Код + Автотесты + Rollback)",
        "mode": "DEVELOPER",
        "template": "[РЫЧАГ L4 · РЕЖИМ: РАЗРАБОТЧИК] При закрытом шлюзе STG-04 внедри решение в код со страховкой отката и зелёными автотестами.",
    },
    "L5": {
        "name": "Практический Полигон (Тарифы / Версии / Полевой тест)",
        "mode": "DEVELOPER",
        "template": "[РЫЧАГ L5 · ПРАКТИКА] Прогони практический кейс на собранной модели и сохрани результат в workspace/05_practice_runs/.",
    },
}


class GateBlockedError(RuntimeError):
    """Raised when an AI or caller tries to advance or code before closing mandatory stage gates."""


class ModeViolationError(RuntimeError):
    """Raised when an action violates the active mode boundary (e.g. mutating product code in EXPLAIN/DELIBERATE)."""


def _is_substantive(text: str, min_chars: int = 8) -> bool:
    s = text.strip()
    if len(s) < min_chars:
        return False
    words = re.findall(r"[A-Za-zА-Яа-яЁё0-9]{2,}", s)
    return len(words) >= 2


@dataclasses.dataclass
class VectorRecord:
    vector_id: VectorId
    claim: str = ""
    evidence_or_source: str = ""
    failure_threshold_delta_theta: str = ""
    verification_anchor: str = ""

    def depth(self) -> int:
        """Compute objective vector elaboration depth 0..3 (blocks single-word or empty fluff)."""
        score = 0
        if _is_substantive(self.claim):
            score += 1
        if _is_substantive(self.evidence_or_source) and _is_substantive(self.failure_threshold_delta_theta):
            score += 1
        if _is_substantive(self.verification_anchor, min_chars=5):
            score += 1
        return score

    @property
    def is_closed(self) -> bool:
        return self.depth() >= 2


class VectorDeepener:
    """'Векторный углубитель информации': decomposes any raw idea/competitor along 5 mandatory vectors."""

    REQUIRED_VECTORS: tuple[VectorId, ...] = (
        "V1_PAIN",
        "V2_COMPETITOR_DELTA_THETA",
        "V3_PROFESSION_ASPECTS",
        "V4_MINIMAL_ENTITIES",
        "V5_PRACTICE_PROOF",
    )

    def __init__(self, topic: str) -> None:
        self.topic = topic
        self.vectors: dict[VectorId, VectorRecord] = {vid: VectorRecord(vid) for vid in self.REQUIRED_VECTORS}

    def fill_vector(
        self,
        vector_id: VectorId,
        *,
        claim: str,
        evidence_or_source: str,
        failure_threshold_delta_theta: str,
        verification_anchor: str = "",
    ) -> int:
        rec = VectorRecord(
            vector_id=vector_id,
            claim=claim,
            evidence_or_source=evidence_or_source,
            failure_threshold_delta_theta=failure_threshold_delta_theta,
            verification_anchor=verification_anchor,
        )
        self.vectors[vector_id] = rec
        return rec.depth()

    def open_vectors(self) -> list[VectorId]:
        return [vid for vid in self.REQUIRED_VECTORS if not self.vectors[vid].is_closed]

    def closed_vectors(self) -> list[VectorId]:
        return [vid for vid in self.REQUIRED_VECTORS if self.vectors[vid].is_closed]

    def summary(self) -> dict[str, Any]:
        return {
            "topic": self.topic,
            "depths": {vid: self.vectors[vid].depth() for vid in self.REQUIRED_VECTORS},
            "closed_count": len(self.closed_vectors()),
            "open_vectors": self.open_vectors(),
            "all_closed": len(self.open_vectors()) == 0,
        }


@dataclasses.dataclass
class PracticeRunRecord:
    case_id: str
    title: str
    hypothesis_a: str
    hypothesis_b: str
    verdict: str
    saved_path: str


class ReversePromptForge:
    """Builds structured reverse prompts & decision levers from a short founder utterance."""

    @staticmethod
    def analyze_utterance(raw_utterance: str, current_stage: StageId) -> dict[str, Any]:
        low = raw_utterance.lower()
        missing_theta: list[str] = []
        if not any(tok in low for tok in ("obsidian", "конкурент", "time planner", "cd", "продукт", "приложен")):
            missing_theta.append("target_contour (CD App | Time Planner | Prompting OS)")
        if not any(tok in low for tok in ("объясн", "обдум", "код", "практик", "тариф", "режим")):
            missing_theta.append("work_mode (EXPLAIN | DELIBERATE | DEVELOPER)")
        if not any(tok in low for tok in ("критер", "доказат", "тест", "провер", "закрыт")):
            missing_theta.append("closure_criterion (автотест Python/TS | полевой прогон)")

        if "объясн" in low or "изучи" in low:
            recommended_lever = "L1"
        elif current_stage in ("STG-01", "STG-02", "STG-03"):
            recommended_lever = "L2"
        elif current_stage == "STG-04":
            recommended_lever = "L3"
        elif "тариф" in low or "практик" in low or current_stage == "STG-06":
            recommended_lever = "L5"
        else:
            recommended_lever = "L4"

        return {
            "raw_utterance": raw_utterance.strip(),
            "detected_stage": current_stage,
            "missing_theta_parameters": missing_theta,
            "recommended_lever": recommended_lever,
            "lever_prompt": PROMPT_LEVERS[recommended_lever]["template"],
            "available_levers": ["L0", recommended_lever, "L3" if recommended_lever != "L3" else "L4"],
        }


class ModeRouter:
    """Code-level mode firewall: prevents mixing Explain, Deliberate, and Developer mutations."""

    def __init__(self, mode: WorkMode = "DELIBERATE") -> None:
        self.mode: WorkMode = mode

    def switch_mode(self, target_mode: WorkMode, stg04_closed: bool) -> WorkMode:
        if target_mode == "DEVELOPER" and not stg04_closed:
            raise GateBlockedError(
                "Переход в РЕЖИМ РАЗРАБОТЧИКА заблокирован кодом: сначала закройте шлюз обдумывания STG-04!"
            )
        self.mode = target_mode
        return self.mode

    def assert_action_allowed(self, action: Literal["read_vault", "deepen_vectors", "mutate_product_code"]) -> bool:
        if action == "mutate_product_code" and self.mode != "DEVELOPER":
            raise ModeViolationError(
                f"Мутация продуктового кода запрещена в режиме {self.mode}! Используйте РЫЧАГ L4 после закрытия STG-04."
            )
        return True


class StagePipelineEngine:
    """6-Stage Closed-Loop Product & Prompting Engine with persistent Stage Journal."""

    def __init__(self, project_name: str, active_workspace_bound: bool = True) -> None:
        self.project_name = project_name
        self.active_workspace_bound = active_workspace_bound
        self.router = ModeRouter("DELIBERATE")
        self.current_stage: StageId = "STG-01"
        self.statuses: dict[StageId, StageStatus] = {sid: ("IN_PROGRESS" if sid == "STG-01" else "OPEN") for sid in STAGE_ORDER}
        self.artifacts: dict[StageId, dict[str, Any]] = {sid: {} for sid in STAGE_ORDER}
        self.deepener = VectorDeepener(project_name)
        self.practice_runs: list[PracticeRunRecord] = []

    def token_efficient_skill_load(self, stage_id: StageId | None = None) -> dict[str, list[str]]:
        """Proves progressive disclosure: ONLY stage-specific profession handlers wake up; others stay asleep (0 tokens)."""
        sid = stage_id or self.current_stage
        awake = list(STAGE_META[sid]["active_handlers"])
        asleep = [sk for sk in ALL_PROFESSION_SKILLS if sk not in awake]
        return {"awake_handlers": awake, "sleeping_zero_token_handlers": asleep}

    def close_stage_01_capture(self, founder_goal: str, theta_bounds: list[str]) -> None:
        if not _is_substantive(founder_goal) or len(theta_bounds) == 0:
            raise GateBlockedError("STG-01 Gate: укажите содержательную цель и минимум 1 граничный параметр theta.")
        self.artifacts["STG-01"] = {"goal": founder_goal, "theta_bounds": list(theta_bounds)}
        self.statuses["STG-01"] = "CLOSED"
        self.current_stage = "STG-02"
        self.statuses["STG-02"] = "IN_PROGRESS"

    def close_stage_02_scout(self, verified_sources: list[dict[str, str]]) -> None:
        if self.statuses["STG-01"] != "CLOSED":
            raise GateBlockedError("STG-02 Gate: сначала закройте STG-01.")
        valid = [
            s for s in verified_sources
            if _is_substantive(s.get("name", ""), 3) and _is_substantive(s.get("competitor_delta_theta", ""))
        ]
        if len(valid) < 2:
            raise GateBlockedError("STG-02 Gate: требуется >= 2 проверенных источников/конкурентов с точкой слома Delta-theta.")
        self.artifacts["STG-02"] = {"sources": valid}
        self.statuses["STG-02"] = "CLOSED"
        self.current_stage = "STG-03"
        self.statuses["STG-03"] = "IN_PROGRESS"

    def close_stage_03_vectors(self) -> None:
        if self.statuses["STG-02"] != "CLOSED":
            raise GateBlockedError("STG-03 Gate: сначала закройте разведку STG-02.")
        open_v = self.deepener.open_vectors()
        if open_v:
            self.statuses["STG-03"] = "BLOCKED"
            raise GateBlockedError(f"STG-03 Gate: не закрыты векторы углубления: {open_v}")
        self.artifacts["STG-03"] = self.deepener.summary()
        self.statuses["STG-03"] = "CLOSED"
        self.current_stage = "STG-04"
        self.statuses["STG-04"] = "IN_PROGRESS"

    def close_stage_04_mutable_logic(self, entities_chain: dict[str, list[str]], falsifier_passed: bool) -> None:
        if self.statuses["STG-03"] != "CLOSED":
            raise GateBlockedError("STG-04 Gate: сначала закройте все 5 векторов в STG-03.")
        for key in ("atoms", "structs", "classes", "models"):
            if not entities_chain.get(key):
                raise GateBlockedError(f"STG-04 Gate: отсутствует уровень декомпозиции '{key}'.")
        if not falsifier_passed:
            self.statuses["STG-04"] = "BLOCKED"
            raise GateBlockedError("STG-04 Gate: не пройден враждебный краш-тест контрпримером Delta-theta.")
        self.artifacts["STG-04"] = {"entities_chain": entities_chain, "falsifier_passed": True}
        self.statuses["STG-04"] = "CLOSED"
        self.current_stage = "STG-05"
        self.statuses["STG-05"] = "IN_PROGRESS"

    def close_stage_05_developer_build(self, changed_files: list[str], tests_exit_zero: bool, rollback_path: str) -> None:
        self.router.switch_mode("DEVELOPER", stg04_closed=(self.statuses["STG-04"] == "CLOSED"))
        self.router.assert_action_allowed("mutate_product_code")
        if not changed_files or not tests_exit_zero or not rollback_path.strip():
            self.statuses["STG-05"] = "BLOCKED"
            raise GateBlockedError("STG-05 Gate: нужны изменённые файлы, exit_code == 0 автотестов и путь отката Rollback.")
        self.artifacts["STG-05"] = {"changed_files": changed_files, "tests_exit_zero": True, "rollback_path": rollback_path}
        self.statuses["STG-05"] = "CLOSED"
        self.current_stage = "STG-06"
        self.statuses["STG-06"] = "IN_PROGRESS"

    def record_practice_and_close_stage_06(self, run: PracticeRunRecord) -> None:
        if self.statuses["STG-05"] != "CLOSED":
            raise GateBlockedError("STG-06 Gate: сначала закройте разработку и автотесты STG-05.")
        self.practice_runs.append(run)
        self.artifacts["STG-06"] = {"practice_cases_count": len(self.practice_runs)}
        self.statuses["STG-06"] = "CLOSED"

    def render_stage_journal_markdown(self) -> str:
        """Render clean GitHub-Flavored Markdown (0% raw HTML) for `_system/STAGE_JOURNAL.md`."""
        closed_n = sum(1 for s in self.statuses.values() if s == "CLOSED")
        md_mode = (
            "АВТОЧТЕНИЕ GEMINI.md АКТИВНО (папка открыта как Workspace, файл <= 24 КБ)"
            if self.active_workspace_bound
            else "РУЧНОЙ ПОДХВАТ ЧЕРЕЗ РЫЧАГ L0 (Workspace не открыт -> читаем Журнал первым ходом)"
        )
        lines: list[str] = [
            f"# Журнал Этапов и Рычагов Управления — {self.project_name}",
            "",
            f"- **Активный режим:** `{self.router.mode}` · **Текущий этап:** `{self.current_stage}` · **Закрыто этапов:** `{closed_n}/6`",
            f"- **Статус `.md`-маяка:** `{md_mode}`",
            "",
            "## 1. Табло этапов конвейера (`Closed-Loop` против бесконечных заметок Obsidian)",
            "",
            "| Этап | Название | Статус | Активные обработчики профессий | Выход на диск |",
            "| :--- | :--- | :---: | :--- | :--- |",
        ]
        for sid in STAGE_ORDER:
            meta = STAGE_META[sid]
            st = self.statuses[sid]
            handlers = ", ".join(f"`{h}`" for h in meta["active_handlers"])
            lines.append(f"| **{sid}** | {meta['title']} | `{st}` | {handlers} | `{meta['output_folder']}` |")

        lines.extend(["", "## 2. Состояние Векторного Углубителя (`V1..V5`)", ""])
        for vid in VectorDeepener.REQUIRED_VECTORS:
            rec = self.deepener.vectors[vid]
            mark = "ЗАКРЫТ" if rec.is_closed else "НЕ ЗАКРЫТ"
            lines.append(f"- `{vid}` (`depth={rec.depth()}/3`, **{mark}**): {rec.claim or 'ожидает проработки'}")

        lines.extend(["", "## 3. Сохранённые практические полигоны (`workspace/05_practice_runs/`)", ""])
        if not self.practice_runs:
            lines.append("- Пока нет записанных практических прогонов.")
        else:
            for pr in self.practice_runs:
                lines.append(f"- **`{pr.case_id}` ({pr.title})**: `{pr.hypothesis_a}` vs `{pr.hypothesis_b}` -> **{pr.verdict}** (`{pr.saved_path}`)")

        lines.extend(["", "## 4. Доступные Промпты-Рычаги для следующего шага", ""])
        for lid, lmeta in PROMPT_LEVERS.items():
            lines.append(f"- **`{lid}` ({lmeta['name']}):** `{lmeta['template']}`")
        return "\n".join(lines) + "\n"


def run_stage_pipeline_verifications() -> dict[str, Any]:
    eng = StagePipelineEngine("Cognitive Decomposer OS (Закрытие этапов против Obsidian)", active_workspace_bound=True)

    # 1. Verify code-level lock: cannot jump to DEVELOPER mode or mutate code while in DELIBERATE / before STG-04!
    premature_dev_blocked = False
    try:
        eng.router.switch_mode("DEVELOPER", stg04_closed=False)
    except GateBlockedError:
        premature_dev_blocked = True
    assert premature_dev_blocked is True

    explain_router = ModeRouter("EXPLAIN")
    explain_code_blocked = False
    try:
        explain_router.assert_action_allowed("mutate_product_code")
    except ModeViolationError:
        explain_code_blocked = True
    assert explain_code_blocked is True

    # 2. Verify Reverse Prompt Forge detects missing theta & picks L2 on early stage
    rev = ReversePromptForge.analyze_utterance("Хочу сделать систему лучше конкурентов с рычагами", "STG-01")
    assert rev["recommended_lever"] == "L2" and len(rev["missing_theta_parameters"]) >= 1

    # 3. Verify progressive disclosure: only stage-specific handlers wake up (6 of 7 sleep at STG-01!)
    load_01 = eng.token_efficient_skill_load("STG-01")
    assert load_01["awake_handlers"] == ["01_reverse-prompt-forge"]
    assert len(load_01["sleeping_zero_token_handlers"]) == 6

    # 4. Walk stages STG-01 -> STG-02, then test that incomplete VectorDeepener blocks STG-03!
    eng.close_stage_01_capture(
        "Единый регламент промптирования, Векторный Углубитель и перенос Журнала Этапов в приложение CD",
        ["GEMINI.md <= 24 KB", "1 чат = 1 этап + общий STAGE_JOURNAL.md", "Закрытие этапов вместо свалки заметок"],
    )
    eng.close_stage_02_scout([
        {
            "name": "Obsidian + Graph View (Bergman & Dvir 2024; Fu et al. 2023)",
            "competitor_delta_theta": "После 50+ заметок граф становится одуванчиком без этапов и без шлюза закрытия задачи",
        },
        {
            "name": "Длинные чаты LLM без внешнего Журнала (Liu et al. 2024, Lost in the Middle)",
            "competitor_delta_theta": "После 30+ ходов проседает удержание ранних ограничений и смешиваются режимы обдумывания и кодинга",
        },
    ])

    # Junk "x" must NOT close vectors!
    eng.deepener.fill_vector("V1_PAIN", claim="x", evidence_or_source="x", failure_threshold_delta_theta="x")
    incomplete_vectors_blocked = False
    try:
        eng.close_stage_03_vectors()
    except GateBlockedError:
        incomplete_vectors_blocked = True
    assert incomplete_vectors_blocked is True

    # 5. Properly close all 5 vectors V1..V5 -> close STG-03 -> STG-04 -> STG-05 -> STG-06
    eng.deepener.fill_vector(
        "V1_PAIN",
        claim="Пользователь тонет в незакрытых заметках и теряет нить этапов между чатами с нейросетью",
        evidence_or_source="Liu et al. 2024 (Lost in the Middle) + полевой разбор Habr #1113532",
        failure_threshold_delta_theta="Срыв удержания контекста после 25-30 сообщений и >50 неструктурированных заметок",
        verification_anchor="STG-01..06 GateCheck",
    )
    eng.deepener.fill_vector(
        "V2_COMPETITOR_DELTA_THETA",
        claim="Obsidian и NotebookLM работают как бесконечное хранилище (Open-Loop) без конечного автомата закрытия этапов",
        evidence_or_source="Сравнение архитектуры хранения файлов против графа шлюзов состояния",
        failure_threshold_delta_theta="0 встроенных проверок готовности к коду и 0 отслеживания незакрытых векторов",
        verification_anchor="VectorDeepener.open_vectors()",
    )
    eng.deepener.fill_vector(
        "V3_PROFESSION_ASPECTS",
        claim="Поэтапное подключение 7 спящих профессий (разведка, онтология, UX-память, право 152-ФЗ, код, Red-Team)",
        evidence_or_source="Progressive Disclosure SKILL.md (0 токенов вне своего этапа, маяк GEMINI.md <= 24 КБ)",
        failure_threshold_delta_theta="Включение всех 7-8 ролей одновременно даёт 15x перерасход токенов и шум",
        verification_anchor="token_efficient_skill_load()",
    )
    eng.deepener.fill_vector(
        "V4_MINIMAL_ENTITIES",
        claim="Цепочка VectorRecord -> StageGate -> ModeRouter -> CausalNodeV7 -> MutableLogicGraph -> StageJournalBar",
        evidence_or_source="09_EXECUTABLE_CAUSAL_NODE_V7_AND_FIREWALL_SUITE.py + 13_EXECUTABLE_PROMPTING_PIPELINE_AND_STAGE_JOURNAL.py",
        failure_threshold_delta_theta="Убери ModeRouter — ИИ пишет код до обдумывания; убери StageJournal — рвётся память между чатами",
        verification_anchor="StagePipelineEngine",
    )
    eng.deepener.fill_vector(
        "V5_PRACTICE_PROOF",
        claim="Сохранение прикладных полигонов (цены Time Planner 290 vs 99 ₽, версии UX) в workspace/05_practice_runs/",
        evidence_or_source="Прогон тарифов и 152-ФЗ в MutableLogicGraph + автотест конвейера STG-01..06",
        failure_threshold_delta_theta="Без папки 05_practice_runs прикладные эксперименты путаются с ядром системы",
        verification_anchor="PracticeRunRecord",
    )
    eng.close_stage_03_vectors()

    eng.close_stage_04_mutable_logic(
        entities_chain={
            "atoms": ["Маяк GEMINI.md <= 24 КБ", "Барьер 3 режимов", "Пять векторов V1..V5", "Шлюз этапа GateCheck"],
            "structs": ["Struct(StageJournalState)", "Struct(PromptLeverPack)"],
            "classes": ["Class(VectorDeepener)", "Class(ModeRouter)", "Class(StagePipelineEngine)"],
            "models": ["Model(ClosedLoopProductWorkbench_CD)"],
        },
        falsifier_passed=True,
    )

    eng.close_stage_05_developer_build(
        changed_files=[
            "12_PROMPTING_REGULATION_VECTOR_DEEPENER_AND_STAGE_JOURNAL.md",
            "13_EXECUTABLE_PROMPTING_PIPELINE_AND_STAGE_JOURNAL.py",
            "_system/STAGE_JOURNAL.md",
        ],
        tests_exit_zero=True,
        rollback_path="backups/v7_pre_patch_20261130",
    )

    eng.record_practice_and_close_stage_06(
        PracticeRunRecord(
            case_id="PRAC-TP-001",
            title="Тарифная воронка Time Planner РФ + 152-ФЗ",
            hypothesis_a="Жёсткий пейволл 290 ₽ на 1-й минуте (viable=False, friction 155 > 120)",
            hypothesis_b="7 дней бесплатно -> 99 ₽ старт -> 290 ₽ продление + оферта 152-ФЗ (viable=True, маржа +65.5 ₽)",
            verdict="Принята гипотеза B для полевого теста; cls_legal сохранён по Early Cutoff",
            saved_path="workspace/05_practice_runs/PRAC-TP-001_pricing_290_vs_99.md",
        )
    )

    journal_md = eng.render_stage_journal_markdown()
    assert not re.search(r"<(div|span|table|tr|td|style|br)\b", journal_md, flags=re.IGNORECASE)
    assert "`6/6`" in journal_md and "PRAC-TP-001" in journal_md

    return {
        "version": "v7.3",
        "status": "PASS",
        "premature_developer_mode_blocked": premature_dev_blocked,
        "explain_mode_code_mutation_blocked": explain_code_blocked,
        "incomplete_vectors_gate_blocked": incomplete_vectors_blocked,
        "sleeping_handlers_at_stg01": len(load_01["sleeping_zero_token_handlers"]),
        "closed_stages": f"{sum(1 for s in eng.statuses.values() if s == 'CLOSED')}/{len(STAGE_ORDER)}",
        "closed_vectors": f"{len(eng.deepener.closed_vectors())}/5",
        "practice_runs_logged": len(eng.practice_runs),
        "journal_gfm_html_tags": 0,
        "canary_mod13": "CANARY_V7_MOD13_4B8D_EXECUTABLE_STAGE_PIPELINE",
    }


if __name__ == "__main__":
    result = run_stage_pipeline_verifications()
    print(json.dumps(result, ensure_ascii=False, indent=2))
    sys.exit(0)
