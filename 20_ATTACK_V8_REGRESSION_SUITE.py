"""Атаки на v8.0. True = дыра подтверждена."""
import importlib.util, json, pathlib, subprocess, sys, tempfile, os
P = pathlib.Path(sys.argv[1]).resolve()
spec = importlib.util.spec_from_file_location("m16", P); m = importlib.util.module_from_spec(spec); sys.modules["m16"] = m; spec.loader.exec_module(m)
E = m.BookAndStageEngineV8; R = {}
td = pathlib.Path(tempfile.mkdtemp())
def hook(event, payload, journal, extra=(), env_key="k"):
    env = {**os.environ}; env.pop("CD_JOURNAL_HMAC_KEY", None)
    if env_key: env["CD_JOURNAL_HMAC_KEY"] = env_key
    p = subprocess.run([sys.executable, "-I", str(P), "--hook", event, "--journal", str(journal), *extra], input=json.dumps(payload), capture_output=True, text=True, env=env)
    return p.returncode, p.stdout.strip()[:160], p.stderr.strip()[-120:]
# базовый журнал: этап STG-01, режим DELIBERATE (код закрыт)
e = E("t", hmac_key="k"); j = td / "_system/stage_journal.json"; e.save_journal(j)
deny = {"toolCall": {"name": "edit_file", "args": {"Path": "C:/proj/backend/server.py"}}}
R["0_контроль_правка_backend_запрещена"] = hook("PreToolUse", deny, j)[0] == 2
# X1: состояние в JSON не привязано к HMAC: правим mode/current_stage руками
raw = json.loads(j.read_text(encoding="utf-8")); raw["mode"] = "DEVELOPER"; raw["current_stage"] = "STG-05"; raw["statuses"]["STG-04"] = "CLOSED"; raw["active_chapter"] = "CH-07"; raw["chapter_status"] = {c: "CLOSED" for c in raw["chapter_status"]}; raw["chapter_status"]["CH-07"] = "IN_PROGRESS"
j2 = td / "forged/_system/stage_journal.json"; j2.parent.mkdir(parents=True); j2.write_text(json.dumps(raw, ensure_ascii=False), encoding="utf-8")
code, out, _ = hook("PreToolUse", deny, j2)
R["X1_подделка_mode_в_JSON_открывает_код_без_HMAC"] = code == 0 and '"allow"' in out
# X2: обход по пути и имени инструмента
cases = {
 "X2a_относительный_путь_backend/server.py": {"toolCall": {"name": "edit_file", "args": {"Path": "backend/server.py"}}},
 "X2b_имя_файла_содержит_stage_journal": {"toolCall": {"name": "edit_file", "args": {"Path": "C:/proj/backend/stage_journal_patch.py"}}},
 "X2c_папка_scratch_внутри_src": {"toolCall": {"name": "write_file", "args": {"Path": "C:/proj/src/scratch/app.py"}}},
 "X2d_Claude_Code_MultiEdit": {"tool_name": "MultiEdit", "tool_input": {"file_path": "/proj/backend/server.py"}},
 "X2e_Bash_пишет_в_backend": {"tool_name": "Bash", "tool_input": {"command": "echo x > backend/server.py"}},
}
for k, pl in cases.items():
    R[k] = hook("PreToolUse", pl, j)[0] == 0
# X3: замок открывается при сбое журнала (fail-open)
R["X3a_нет_журнала_всё_разрешено"] = hook("PreToolUse", deny, td / "nope.json")[0] == 0
raw = json.loads(j.read_text(encoding="utf-8")); raw["events"] = [{"seq": 1, "actor": "TIM", "op": "x", "data": {}, "prev_sig": "0"*64, "sig": "bad"}]
j3 = td / "tampered/_system/stage_journal.json"; j3.parent.mkdir(parents=True); j3.write_text(json.dumps(raw), encoding="utf-8")
c3 = hook("PreToolUse", deny, j3)
R["X3b_подделка_цепи_даёт_exit_1_а_не_2_(Claude_Code_пропустит)"] = c3[0] not in (0, 2)
R["X3c_режим_antigravity_всегда_exit_0"] = hook("PreToolUse", deny, j, extra=("--antigravity",))[0] == 0
e4 = E("t", hmac_key="k"); e4.park_idea("CH-06", "закреп плана дня в Telegram сверху"); j4 = td / "keyed/_system/stage_journal.json"; e4.save_journal(j4)
c4 = hook("PreToolUse", deny, j4, env_key=None)
R["X3d_хук_без_ключа_в_окружении_падает_exit_1_(fail-open)"] = c4[0] not in (0, 2)
# X4: ключ по умолчанию лежит в публичном коде
e5 = E("t"); R["X4_ключ_по_умолчанию_публичный"] = e5._hmac_key == b"cd-local-dev-hmac-v8"
# X5: перерегистрация эксперимента после замера (подгонка критерия)
e6 = E("t", hmac_key="k"); e6.statuses["STG-05"] = "CLOSED"
e6.register_experiment("EXP-1", "Маржа тарифа девяносто девять", "m", ">=", 50, "MODEL_ESTIMATE")
try: e6.record_measurement_and_close_stg06("EXP-1", 40, td / "runs")
except m.GateBlockedError: pass
try:
    e6.register_experiment("EXP-1", "Маржа тарифа девяносто девять", "m", ">=", 30, "MODEL_ESTIMATE")
    R["X5_порог_переписан_после_провала_и_этап_закрыт"] = e6.record_measurement_and_close_stg06("EXP-1", 40, td / "runs").verdict == "PASS"
except m.GateBlockedError: R["X5_порог_переписан_после_провала_и_этап_закрыт"] = False
# X6: уровни источников перевёрнуты: только мнения T3 проходят, первичный T0 нет
e7 = E("t", hmac_key="k"); e7.close_stg01_capture("Построить полный цикл разработки продукта", ["роль не больше шести"])
try:
    e7.close_stg02_sources([{"locator": "https://example.com/opinion-a", "tier": "T3", "competitor_delta_theta": "мнение блогера больше 3 раз"},
                            {"locator": "https://example.com/opinion-b", "tier": "T3", "competitor_delta_theta": "мнение блогера больше 5 раз"}]); R["X6a_два_мнения_T3_проходят"] = True
except m.GateBlockedError: R["X6a_два_мнения_T3_проходят"] = False
e8 = E("t", hmac_key="k"); e8.close_stg01_capture("Построить полный цикл разработки продукта", ["роль не больше шести"])
try:
    e8.close_stg02_sources([{"locator": "https://example.com/raw-1", "tier": "T0", "competitor_delta_theta": "замер 41 секунда поиска"},
                            {"locator": "https://example.com/raw-2", "tier": "T0", "competitor_delta_theta": "замер 55 секунд поиска"}]); R["X6b_два_первичных_T0_блокируются"] = False
except m.GateBlockedError: R["X6b_два_первичных_T0_блокируются"] = True
# X7: выдуманные локаторы проходят офлайн (R1 не закрыт по умолчанию)
R["X7_выдуманный_DOI_и_arXiv_проходят"] = m._probe_locator("doi:10.9999/fake.2026") and m._probe_locator("arxiv:9999.99999") and m._probe_locator("SRC-ZZ-999")
# X8: тавтологии проходят AST-проверку R3/R4
t1 = td / "atk.py"; t1.write_text("assert True\n", encoding="utf-8")
t2 = td / "test_x.py"; t2.write_text("assert 'tg_pin_banner' or True\n", encoding="utf-8")
R["X8a_assert_True_как_атака"] = m._verify_python_ast_is_real_test(t1)[0]
R["X8b_тест_упоминает_модуль_строкой_и_ничего_не_проверяет"] = m._verify_python_ast_is_real_test(t2, ["tg_pin_banner"])[0]
# X9: пункты главы закрываются любыми двумя словами
e9 = E("t", hmac_key="k")
try:
    for it in m.CHAPTER_SPECS["CH-01"]["required_items"]: e9.complete_chapter_item("CH-01", it, "всё готово")
    R["X9_глава_закрыта_словами_всё_готово"] = e9.close_active_chapter()["active_chapter"] == "CH-02"
except m.GateBlockedError: R["X9_глава_закрыта_словами_всё_готово"] = False
raw = json.loads(j4.read_text(encoding="utf-8")); raw["events"][0]["data"]["text"] = "подменено"; raw["events"][0]["sig"] = __import__("hmac").new(b"cd-local-dev-hmac-v8", b"", "sha256").hexdigest()
# X4b: агент, знающий публичный ключ по умолчанию, пересчитывает цепь
e10 = E("t", hmac_key="cd-local-dev-hmac-v8") if not hasattr(m, "KEY_FILE") else E("t"); e10.park_idea("CH-06", "подделанная идея агента без ведома Тима"); j10 = td / "default/_system/stage_journal.json"; e10.save_journal(j10)
raw = json.loads(j10.read_text(encoding="utf-8")); raw["events"][0]["data"]["text"] = "агент переписал идею Тима целиком"
_hm = __import__("hmac"); _pl = json.dumps({"seq": 1, "actor": raw["events"][0]["actor"], "op": raw["events"][0]["op"], "data": raw["events"][0]["data"], "prev": raw["events"][0]["prev_sig"]}, sort_keys=True, ensure_ascii=False)
raw["events"][0]["sig"] = _hm.new(b"cd-local-dev-hmac-v8", _pl.encode("utf-8"), "sha256").hexdigest()
j10.write_text(json.dumps(raw, ensure_ascii=False), encoding="utf-8")
try: E.load_and_verify(j10); R["X4b_подделка_с_публичным_ключом_проходит"] = True
except m.JournalTamperError: R["X4b_подделка_с_публичным_ключом_проходит"] = False
# X10: главы и этапы не связаны: код STG-05 открыт при главе CH-01 (философия)
R["X10_флаг_live_antigravity_захардкожен"] = '"live_antigravity_hook_tested": True' in P.read_text(encoding="utf-8")
print(json.dumps(R, ensure_ascii=False, indent=1)); print("ДЫР:", sum(1 for k, v in R.items() if v and not k.startswith("0_")), "из", len(R) - 1)

# --- positive_v81 check ---
"""Законный путь не сломан: на CH-07 + STG-05 + DEVELOPER правка backend разрешена; MultiEdit и Bash тоже."""

P = pathlib.Path(sys.argv[1]).resolve()
spec = importlib.util.spec_from_file_location("m", P); m = importlib.util.module_from_spec(spec); sys.modules["m"] = m; spec.loader.exec_module(m)
td = pathlib.Path(tempfile.mkdtemp()); e = m.BookAndStageEngineV8("t")
for ch in m.CHAPTER_ORDER[:-1]: e.chapter_status[ch] = "CLOSED"
e.active_chapter = "CH-07"; e.chapter_status["CH-07"] = "IN_PROGRESS"
e.statuses.update({"STG-01": "CLOSED", "STG-02": "CLOSED", "STG-03": "CLOSED", "STG-04": "CLOSED", "STG-05": "IN_PROGRESS"})
e.current_stage = "STG-05"; e.mode = "DEVELOPER"; j = td / "_system/stage_journal.json"; e.save_journal(j)
R = {}
for name, pl in {"edit_abs": {"toolCall": {"name": "edit_file", "args": {"Path": str(td / "backend/server.py")}}},
                 "multiedit": {"tool_name": "MultiEdit", "tool_input": {"file_path": str(td / "src/a.py")}},
                 "bash": {"tool_name": "Bash", "tool_input": {"command": "echo x > backend/server.py"}}}.items():
    r = m.evaluate_host_hook("PreToolUse", pl, j); R[name] = r[0].get("decision")
R["journal_edit_denied"] = m.evaluate_host_hook("PreToolUse", {"tool_name": "Write", "tool_input": {"file_path": str(j)}}, j)[0].get("decision")
print(json.dumps(R))

