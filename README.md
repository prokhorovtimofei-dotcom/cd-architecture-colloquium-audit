# Cognitive Decomposer & Prompting Stage-Closure OS v7.3 — Единый Регламент Промптирования, Векторный Углубитель, Конструктор Меняемой Логики и Самопроверяемый Пакет

> **Версия пакета:** **`v7.3`**
> - **Главное ядро (`MOD-01..13`):** единый регламент работы с нейросетями (`MOD-12`), кодовый движок этапов, 3 режимов (`Объяснение` / `Обдумывание` / `Разработчик`), Векторного Углубителя `V1..V5` и вечного Журнала этапов (`MOD-13`: [`13_EXECUTABLE_PROMPTING_PIPELINE_AND_STAGE_JOURNAL.py`](./13_EXECUTABLE_PROMPTING_PIPELINE_AND_STAGE_JOURNAL.py)), реактивный узел `CausalNode v7.2` и конструктор меняемой логики `MutableLogicGraph` (`MOD-09`: [`09_EXECUTABLE_CAUSAL_NODE_V7_AND_FIREWALL_SUITE.py`](./09_EXECUTABLE_CAUSAL_NODE_V7_AND_FIREWALL_SUITE.py), закрыты все `12/12` атак Раунда 2).
> - **Разделение Системы и Практики:** ядро определяет *как и на каком этапе запускаются промпты, векторы углубления и агенты-обработчики профессий* и как это переносится в приложение **Cognitive Decomposer** (система закрытия этапов вместо бесконечного складирования заметок Obsidian); частные кейсы (тарифы `Time Planner 290 ₽ vs 99 ₽`, версии UX, разборы конкурентов) хранятся как практические прогоны в `workspace/05_practice_runs/`.

---

## Карта всех 13 модулей репозитория (`v7.3`)

| № | Файл в корне `main` | Прямая Raw-ссылка | Токен целостности (`Canary`) |
| :-: | :--- | :--- | :---: |
| **01** | [`01_PROMPTING_AND_COUNCIL_DSTAR_OS.md`](./01_PROMPTING_AND_COUNCIL_DSTAR_OS.md) | `https://raw.githubusercontent.com/prokhorovtimofei-dotcom/cd-architecture-colloquium-audit/main/01_PROMPTING_AND_COUNCIL_DSTAR_OS.md` | `CANARY_V7_MOD01_8F3A_TWO_LEVEL_ROUTER` |
| **02** | [`02_COLLOQUIUM_ENTITY_ENGINE_V6.md`](./02_COLLOQUIUM_ENTITY_ENGINE_V6.md) | `https://raw.githubusercontent.com/prokhorovtimofei-dotcom/cd-architecture-colloquium-audit/main/02_COLLOQUIUM_ENTITY_ENGINE_V6.md` | `CANARY_V7_MOD02_4C9E_REACTIVE_CAUSAL_NODE` |
| **03** | [`03_THREE_LAYER_ONTOLOGY_AND_SLIDER.md`](./03_THREE_LAYER_ONTOLOGY_AND_SLIDER.md) | `https://raw.githubusercontent.com/prokhorovtimofei-dotcom/cd-architecture-colloquium-audit/main/03_THREE_LAYER_ONTOLOGY_AND_SLIDER.md` | `CANARY_V7_MOD03_7B2D_POLARITY_AND_ENVELOPE` |
| **04** | [`04_INPUT_EPISTEMOLOGY_AND_RAW_FIREWALL.md`](./04_INPUT_EPISTEMOLOGY_AND_RAW_FIREWALL.md) | `https://raw.githubusercontent.com/prokhorovtimofei-dotcom/cd-architecture-colloquium-audit/main/04_INPUT_EPISTEMOLOGY_AND_RAW_FIREWALL.md` | `CANARY_V7_MOD04_3E6A_TARSKI_ENVELOPE_FIREWALL` |
| **05** | [`05_DEVELOPER_WORKBENCH_VS_OBSIDIAN_ECOSYSTEM.md`](./05_DEVELOPER_WORKBENCH_VS_OBSIDIAN_ECOSYSTEM.md) | `https://raw.githubusercontent.com/prokhorovtimofei-dotcom/cd-architecture-colloquium-audit/main/05_DEVELOPER_WORKBENCH_VS_OBSIDIAN_ECOSYSTEM.md` | `CANARY_V7_MOD05_9D1C_DUAL_WEDGE_GFM` |
| **06** | [`06_EXTERNAL_AI_STRICT_AUDIT_PROTOCOL.md`](./06_EXTERNAL_AI_STRICT_AUDIT_PROTOCOL.md) | `https://raw.githubusercontent.com/prokhorovtimofei-dotcom/cd-architecture-colloquium-audit/main/06_EXTERNAL_AI_STRICT_AUDIT_PROTOCOL.md` | `CANARY_V7_MOD06_5A4F_FROZEN_RUBRIC_100` |
| **07** | [`07_SCIENTIFIC_MONOGRAPH_FILETREE_SOURCES_AND_COGNITIVE_STYLE.md`](./07_SCIENTIFIC_MONOGRAPH_FILETREE_SOURCES_AND_COGNITIVE_STYLE.md) | `https://raw.githubusercontent.com/prokhorovtimofei-dotcom/cd-architecture-colloquium-audit/main/07_SCIENTIFIC_MONOGRAPH_FILETREE_SOURCES_AND_COGNITIVE_STYLE.md` | `CANARY_V7_MOD07_2C8B_MONOGRAPH_25_SOURCES` |
| **08** | [`08_AUDIT_ROUND1_CHANGELOG_AND_PROOFS.md`](./08_AUDIT_ROUND1_CHANGELOG_AND_PROOFS.md) | `https://raw.githubusercontent.com/prokhorovtimofei-dotcom/cd-architecture-colloquium-audit/main/08_AUDIT_ROUND1_CHANGELOG_AND_PROOFS.md` | `CANARY_V7_MOD08_6F1D_CLOSURE_EVIDENCE` |
| **09** | [`09_EXECUTABLE_CAUSAL_NODE_V7_AND_FIREWALL_SUITE.py`](./09_EXECUTABLE_CAUSAL_NODE_V7_AND_FIREWALL_SUITE.py) | `https://raw.githubusercontent.com/prokhorovtimofei-dotcom/cd-architecture-colloquium-audit/main/09_EXECUTABLE_CAUSAL_NODE_V7_AND_FIREWALL_SUITE.py` | `CANARY_V7_MOD09_1E7C_EXECUTABLE_STDLIB_PROOFS` |
| **10** | [`10_PHILOSOPHY_MATH_BUSINESS_AND_MUTABLE_LOGIC_AGENCY.md`](./10_PHILOSOPHY_MATH_BUSINESS_AND_MUTABLE_LOGIC_AGENCY.md) | `https://raw.githubusercontent.com/prokhorovtimofei-dotcom/cd-architecture-colloquium-audit/main/10_PHILOSOPHY_MATH_BUSINESS_AND_MUTABLE_LOGIC_AGENCY.md` | `CANARY_V7_MOD10_4D8E_TRIPLE_CLOSURE_MUTABLE_LOGIC` |
| **11** | [`11_AI_TO_AI_COLLOQUIUM_MEMO_AND_OPEN_QUESTIONS.md`](./11_AI_TO_AI_COLLOQUIUM_MEMO_AND_OPEN_QUESTIONS.md) | `https://raw.githubusercontent.com/prokhorovtimofei-dotcom/cd-architecture-colloquium-audit/main/11_AI_TO_AI_COLLOQUIUM_MEMO_AND_OPEN_QUESTIONS.md` | `CANARY_V7_MOD11_7A3B_PEER_AI_DIALOGUE` |
| **12** | [`12_PROMPTING_REGULATION_VECTOR_DEEPENER_AND_STAGE_JOURNAL.md`](./12_PROMPTING_REGULATION_VECTOR_DEEPENER_AND_STAGE_JOURNAL.md) | `https://raw.githubusercontent.com/prokhorovtimofei-dotcom/cd-architecture-colloquium-audit/main/12_PROMPTING_REGULATION_VECTOR_DEEPENER_AND_STAGE_JOURNAL.md` | `CANARY_V7_MOD12_9E2A_STAGE_CLOSURE_ENGINE` |
| **13** | [`13_EXECUTABLE_PROMPTING_PIPELINE_AND_STAGE_JOURNAL.py`](./13_EXECUTABLE_PROMPTING_PIPELINE_AND_STAGE_JOURNAL.py) | `https://raw.githubusercontent.com/prokhorovtimofei-dotcom/cd-architecture-colloquium-audit/main/13_EXECUTABLE_PROMPTING_PIPELINE_AND_STAGE_JOURNAL.py` | `CANARY_V7_MOD13_4B8D_EXECUTABLE_STAGE_PIPELINE` |

---

## Быстрый запуск обоих исполняемых контуров проверки (`0` внешних библиотек)

```bash
PYTHONHASHSEED=0 python -I 09_EXECUTABLE_CAUSAL_NODE_V7_AND_FIREWALL_SUITE.py
PYTHONHASHSEED=0 python -I 13_EXECUTABLE_PROMPTING_PIPELINE_AND_STAGE_JOURNAL.py
```
