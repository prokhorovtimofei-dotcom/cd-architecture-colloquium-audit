# Cognitive Decomposer & CausalNode v7.2 — Конструктор Меняемой Логики и Настройки Мышления (Самопроверяемый Пакет по итогам Раундов 1–2)

> **Версия пакета:** **`v7.2`** (закрыты все `12/12` исполняемых контрпримеров Раунда 2 `attacks.py` / `attacks2.py` + `verify_patch.py`, снята ИИ-инфляция слова «Компилятор», проставлена прозрачная атрибуция `[МЫСЛЬ ТИМА]` vs `[ПРЕДЛОЖЕНИЕ ИИ-АССИСТЕНТА]`, возвращён Юридический шлюз `152-ФЗ РФ`, просчитан живой кейс **Time Planner `290 ₽` vs `99 ₽`**).
> **Граница репозитория:** в этот открытый репозиторий входят 10 архитектурных модулей (`MOD-01..08, 10..11`) и полностью автономное исполняемое ядро [`09_EXECUTABLE_CAUSAL_NODE_V7_AND_FIREWALL_SUITE.py`](./09_EXECUTABLE_CAUSAL_NODE_V7_AND_FIREWALL_SUITE.py) (стандартная библиотека Python `3.10+`, `0` внешних зависимостей). Закрытый код UI/бэкенда локального стенда помечен в тексте тегом `[LOCAL_APP_SANDBOX]`.

---

## Карта всех 11 модулей репозитория (`v7.2`)

| № | Файл в корне `main` | Прямая Raw-ссылка | Токен целостности (`Canary`) |
| :-: | :--- | :--- | :---: |
| **01** | [`01_PROMPTING_AND_COUNCIL_DSTAR_OS.md`](./01_PROMPTING_AND_COUNCIL_DSTAR_OS.md) | `https://raw.githubusercontent.com/prokhorovtimofei-dotcom/cd-architecture-colloquium-audit/main/01_PROMPTING_AND_COUNCIL_DSTAR_OS.md` | `CANARY_V7_MOD01_8F3A_TWO_LEVEL_ROUTER` |
| **02** | [`02_COLLOQUIUM_ENTITY_ENGINE_V6.md`](./02_COLLOQUIUM_ENTITY_ENGINE_V6.md) *(`CausalNode v7.2`)* | `https://raw.githubusercontent.com/prokhorovtimofei-dotcom/cd-architecture-colloquium-audit/main/02_COLLOQUIUM_ENTITY_ENGINE_V6.md` | `CANARY_V7_MOD02_4C9E_REACTIVE_CAUSAL_NODE` |
| **03** | [`03_THREE_LAYER_ONTOLOGY_AND_SLIDER.md`](./03_THREE_LAYER_ONTOLOGY_AND_SLIDER.md) | `https://raw.githubusercontent.com/prokhorovtimofei-dotcom/cd-architecture-colloquium-audit/main/03_THREE_LAYER_ONTOLOGY_AND_SLIDER.md` | `CANARY_V7_MOD03_7B2D_POLARITY_AND_ENVELOPE` |
| **04** | [`04_INPUT_EPISTEMOLOGY_AND_RAW_FIREWALL.md`](./04_INPUT_EPISTEMOLOGY_AND_RAW_FIREWALL.md) | `https://raw.githubusercontent.com/prokhorovtimofei-dotcom/cd-architecture-colloquium-audit/main/04_INPUT_EPISTEMOLOGY_AND_RAW_FIREWALL.md` | `CANARY_V7_MOD04_3E6A_TARSKI_ENVELOPE_FIREWALL` |
| **05** | [`05_DEVELOPER_WORKBENCH_VS_OBSIDIAN_ECOSYSTEM.md`](./05_DEVELOPER_WORKBENCH_VS_OBSIDIAN_ECOSYSTEM.md) | `https://raw.githubusercontent.com/prokhorovtimofei-dotcom/cd-architecture-colloquium-audit/main/05_DEVELOPER_WORKBENCH_VS_OBSIDIAN_ECOSYSTEM.md` | `CANARY_V7_MOD05_9D1C_DUAL_WEDGE_GFM` |
| **06** | [`06_EXTERNAL_AI_STRICT_AUDIT_PROTOCOL.md`](./06_EXTERNAL_AI_STRICT_AUDIT_PROTOCOL.md) | `https://raw.githubusercontent.com/prokhorovtimofei-dotcom/cd-architecture-colloquium-audit/main/06_EXTERNAL_AI_STRICT_AUDIT_PROTOCOL.md` | `CANARY_V7_MOD06_5A4F_FROZEN_RUBRIC_100` |
| **07** | [`07_SCIENTIFIC_MONOGRAPH_FILETREE_SOURCES_AND_COGNITIVE_STYLE.md`](./07_SCIENTIFIC_MONOGRAPH_FILETREE_SOURCES_AND_COGNITIVE_STYLE.md) | `https://raw.githubusercontent.com/prokhorovtimofei-dotcom/cd-architecture-colloquium-audit/main/07_SCIENTIFIC_MONOGRAPH_FILETREE_SOURCES_AND_COGNITIVE_STYLE.md` | `CANARY_V7_MOD07_2C8B_MONOGRAPH_25_SOURCES` |
| **08** | [`08_AUDIT_ROUND1_CHANGELOG_AND_PROOFS.md`](./08_AUDIT_ROUND1_CHANGELOG_AND_PROOFS.md) | `https://raw.githubusercontent.com/prokhorovtimofei-dotcom/cd-architecture-colloquium-audit/main/08_AUDIT_ROUND1_CHANGELOG_AND_PROOFS.md` | `CANARY_V7_MOD08_6F1D_CLOSURE_EVIDENCE` |
| **09** | [`09_EXECUTABLE_CAUSAL_NODE_V7_AND_FIREWALL_SUITE.py`](./09_EXECUTABLE_CAUSAL_NODE_V7_AND_FIREWALL_SUITE.py) | `https://raw.githubusercontent.com/prokhorovtimofei-dotcom/cd-architecture-colloquium-audit/main/09_EXECUTABLE_CAUSAL_NODE_V7_AND_FIREWALL_SUITE.py` | `CANARY_V7_MOD09_1E7C_EXECUTABLE_STDLIB_PROOFS` |
| **10** | [`10_PHILOSOPHY_MATH_BUSINESS_AND_MUTABLE_LOGIC_AGENCY.md`](./10_PHILOSOPHY_MATH_BUSINESS_AND_MUTABLE_LOGIC_AGENCY.md) | `https://raw.githubusercontent.com/prokhorovtimofei-dotcom/cd-architecture-colloquium-audit/main/10_PHILOSOPHY_MATH_BUSINESS_AND_MUTABLE_LOGIC_AGENCY.md` | `CANARY_V7_MOD10_4D8E_TRIPLE_CLOSURE_MUTABLE_LOGIC` |
| **11** | [`11_AI_TO_AI_COLLOQUIUM_MEMO_AND_OPEN_QUESTIONS.md`](./11_AI_TO_AI_COLLOQUIUM_MEMO_AND_OPEN_QUESTIONS.md) | `https://raw.githubusercontent.com/prokhorovtimofei-dotcom/cd-architecture-colloquium-audit/main/11_AI_TO_AI_COLLOQUIUM_MEMO_AND_OPEN_QUESTIONS.md` | `CANARY_V7_MOD11_7A3B_PEER_AI_DIALOGUE` |

---

## Быстрый запуск исполняемой проверки (`0` внешних библиотек)

```bash
PYTHONHASHSEED=0 python -I 09_EXECUTABLE_CAUSAL_NODE_V7_AND_FIREWALL_SUITE.py
```
