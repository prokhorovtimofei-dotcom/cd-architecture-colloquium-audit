"""Законный путь не сломан: на CH-07 + STG-05 + DEVELOPER правка backend разрешена; MultiEdit и Bash тоже."""
import importlib.util, json, pathlib, subprocess, sys, tempfile, os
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
