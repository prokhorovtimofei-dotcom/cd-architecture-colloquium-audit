# Cognitive Decomposer & Colloquium v6.0 — Modular Architecture Audit Pack

> **Назначение репозитория:** открытый, модульно разделённый архитектурно-научный пакет спецификаций проекта **Cognitive Decomposer (CD)** для независимого жёсткого аудита внешними ИИ-системами и системными архитекторами.
> **Принцип упаковки:** каждый из 6 столпов архитектуры вынесен в **отдельный изолированный файл** и оформлен по причинному стандарту Коллоквиума (`[!] Стена -> [Ω] Вход и Границы -> [→] Механизм -> [ƒ] Ядро -> [🔍] Анатомия -> [↳] Краш-тест Δθ`).

---

## Карта разделённых файлов репозитория (читать строго все 7 модулей)

| № | Файл модуля | Прямая Raw-ссылка для ИИ-чтения без HTML-обёртки | Контрольный ключ чтения (`Canary ID`) |
| :-: | :--- | :--- | :---: |
| **01** | [`01_PROMPTING_AND_COUNCIL_DSTAR_OS.md`](./01_PROMPTING_AND_COUNCIL_DSTAR_OS.md) | `https://raw.githubusercontent.com/prokhorovtimofei-dotcom/cd-architecture-colloquium-audit/main/01_PROMPTING_AND_COUNCIL_DSTAR_OS.md` | `CANARY-CD-01-BEACON-DSTAR` |
| **02** | [`02_COLLOQUIUM_ENTITY_ENGINE_V6.md`](./02_COLLOQUIUM_ENTITY_ENGINE_V6.md) | `https://raw.githubusercontent.com/prokhorovtimofei-dotcom/cd-architecture-colloquium-audit/main/02_COLLOQUIUM_ENTITY_ENGINE_V6.md` | `CANARY-CD-02-BOTTLENECK-V6` |
| **03** | [`03_THREE_LAYER_ONTOLOGY_AND_SLIDER.md`](./03_THREE_LAYER_ONTOLOGY_AND_SLIDER.md) | `https://raw.githubusercontent.com/prokhorovtimofei-dotcom/cd-architecture-colloquium-audit/main/03_THREE_LAYER_ONTOLOGY_AND_SLIDER.md` | `CANARY-CD-03-STRATA-300X180` |
| **04** | [`04_INPUT_EPISTEMOLOGY_AND_RAW_FIREWALL.md`](./04_INPUT_EPISTEMOLOGY_AND_RAW_FIREWALL.md) | `https://raw.githubusercontent.com/prokhorovtimofei-dotcom/cd-architecture-colloquium-audit/main/04_INPUT_EPISTEMOLOGY_AND_RAW_FIREWALL.md` | `CANARY-CD-04-WEIGHT-ZERO-RAW` |
| **05** | [`05_DEVELOPER_WORKBENCH_VS_OBSIDIAN_ECOSYSTEM.md`](./05_DEVELOPER_WORKBENCH_VS_OBSIDIAN_ECOSYSTEM.md) | `https://raw.githubusercontent.com/prokhorovtimofei-dotcom/cd-architecture-colloquium-audit/main/05_DEVELOPER_WORKBENCH_VS_OBSIDIAN_ECOSYSTEM.md` | `CANARY-CD-05-H-WORKBENCH` |
| **06** | [`06_EXTERNAL_AI_STRICT_AUDIT_PROTOCOL.md`](./06_EXTERNAL_AI_STRICT_AUDIT_PROTOCOL.md) | `https://raw.githubusercontent.com/prokhorovtimofei-dotcom/cd-architecture-colloquium-audit/main/06_EXTERNAL_AI_STRICT_AUDIT_PROTOCOL.md` | `CANARY-CD-06-RUBRIC-100` |
| **07** | [`07_SCIENTIFIC_MONOGRAPH_FILETREE_SOURCES_AND_COGNITIVE_STYLE.md`](./07_SCIENTIFIC_MONOGRAPH_FILETREE_SOURCES_AND_COGNITIVE_STYLE.md) | `https://raw.githubusercontent.com/prokhorovtimofei-dotcom/cd-architecture-colloquium-audit/main/07_SCIENTIFIC_MONOGRAPH_FILETREE_SOURCES_AND_COGNITIVE_STYLE.md` | `CANARY-CD-07-MONOGRAPH-23SRC` |

---

## Инструкция для проверяющей нейросети (Fail-Closed Gate)

1. **Запрет на галлюцинацию по названиям файлов:** прежде чем выставлять любой балл, ты обязана реально загрузить и прочитать содержимое каждого из файлов `01..06` (по прямым ссылкам на файлы или через `raw.githubusercontent.com`) и в первом блоке ответа выписать **внутреннюю контрольную фразу** (`Control Phrase`), спрятанную в конце каждого из 6 файлов.
2. **Если у тебя нет доступа к веб-чтению или открылся только `README.md`:** немедленно сообщи `STATUS: PARTIAL_OR_BLOCKED_FETCH` и перечисли, какие именно файлы `01..06` не удалось прочитать, чтобы человек вставил их текст напрямую. Выдумывать содержание непрочитанных файлов строго запрещено.
