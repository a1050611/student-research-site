"use client";

import React, { useState, useEffect, useRef } from "react";

// 定義型別
interface Task {
  id: string;
  name: string;
  startDate: string;
  startTime: string;
  endDate: string;
  endTime: string;
  progress: number; // 自評百分比 0-100
}

interface Reflection {
  id: string;
  content: string;
}

interface DailyRecord {
  studyTime: number; // 秒數
  punchedIn: boolean;
  tasks: Task[];
  reflections: Reflection[];
  customTitleNote: string; // 每份日誌頂部空格可編輯的內容
}

export default function StudyLogDashboard() {
  // 5. 每日更新日誌 - 日期選擇狀態 (格式: YYYY-MM-DD)
  const [selectedDate, setSelectedDate] = useState<string>(() => {
    const today = new Date();
    return today.toISOString().split("T")[0];
  });

  // 全域按日期儲存的資料庫狀態
  const [db, setDb] = useState<{ [date: string]: DailyRecord }>({});

  // 獲取當前選定日期的資料，若無則初始化
  const currentRecord = db[selectedDate] || {
    studyTime: 0,
    punchedIn: false,
    tasks: [],
    reflections: [],
    customTitleNote: "填寫今日研究核心主題...", // 預設的空格內容
  };

  // 頂部可編輯空格內容的臨時文字狀態
  const [tempNote, setTempNote] = useState(currentRecord.customTitleNote);

  // 當切換日期時，同步更新頂部空格的文字
  useEffect(() => {
    setTempNote(currentRecord.customTitleNote || "填寫今日研究核心主題...");
  }, [selectedDate, currentRecord.customTitleNote]);

  const updateCurrentRecord = (updatedFields: Partial<DailyRecord>) => {
    setDb((prev) => ({
      ...prev,
      [selectedDate]: {
        ...currentRecord,
        ...updatedFields,
      },
    }));
  };

  // 儲存頂部空格編輯內容
  const handleSaveTitleNote = () => {
    updateCurrentRecord({ customTitleNote: tempNote });
    alert("頂部日誌內容已儲存！");
  };

  // 將 YYYY-MM-DD 轉成 年/月/日 格式顯示
  const formatDisplayDate = (dateStr: string) => {
    if (!dateStr) return "";
    const [y, m, d] = dateStr.split("-");
    return `${y}/${m}/${d}`;
  };

  // 1. 今日學習時間 (計時器相關狀態)
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [currentTaskName, setCurrentTaskName] = useState("未命名研究任務");
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (isTimerRunning) {
      timerRef.current = setInterval(() => {
        setDb((prev) => {
          const record = prev[selectedDate] || { studyTime: 0, punchedIn: false, tasks: [], reflections: [], customTitleNote: "" };
          return {
            ...prev,
            [selectedDate]: {
              ...record,
              studyTime: record.studyTime + 1,
            },
          };
        });
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isTimerRunning, selectedDate]);

  // 2. 每日打卡 - 月曆選年月狀態（設為當前年份）
  const [calendarYear, setCalendarYear] = useState(new Date().getFullYear());
  const [calendarMonth, setCalendarMonth] = useState(new Date().getMonth()); // 0-11

  // 3. 任務完成狀況 - 新增任務表單狀態
  const [newPresetTaskName, setNewPresetTaskName] = useState("");
  const [taskStartDate, setTaskStartDate] = useState(selectedDate);
  const [taskStartTime, setTaskStartTime] = useState("09:00");
  const [taskEndDate, setTaskEndDate] = useState(selectedDate);
  const [taskEndTime, setTaskEndTime] = useState("18:00");
  const [taskProgress, setTaskProgress] = useState(0);
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);

  // 4. 復盤區 - 新增心得狀態
  const [newReflection, setNewReflection] = useState("");

  // 格式化計時器時間 (HH:MM:SS)
  const formatTime = (totalSeconds: number) => {
    const hrs = Math.floor(totalSeconds / 3600).toString().padStart(2, "0");
    const mins = Math.floor((totalSeconds % 3600) / 60).toString().padStart(2, "0");
    const secs = (totalSeconds % 60).toString().padStart(2, "0");
    return `${hrs}:${mins}:${secs}`;
  };

  // 處理新增/編輯任務
  const handleSaveTask = () => {
    if (!newPresetTaskName.trim()) return;

    if (editingTaskId) {
      const updatedTasks = currentRecord.tasks.map((t) =>
        t.id === editingTaskId
          ? {
              ...t,
              name: newPresetTaskName,
              startDate: taskStartDate,
              startTime: taskStartTime,
              endDate: taskEndDate,
              endTime: taskEndTime,
              progress: taskProgress,
            }
          : t
      );
      updateCurrentRecord({ tasks: updatedTasks });
      setEditingTaskId(null);
    } else {
      const newTask: Task = {
        id: Date.now().toString(),
        name: newPresetTaskName,
        startDate: taskStartDate,
        startTime: taskStartTime,
        endDate: taskEndDate,
        endTime: taskEndTime,
        progress: taskProgress,
      };
      updateCurrentRecord({ tasks: [...currentRecord.tasks, newTask] });
    }

    setNewPresetTaskName("");
    setTaskProgress(0);
  };

  // 填入編輯任務
  const handleEditTaskClick = (task: Task) => {
    setEditingTaskId(task.id);
    setNewPresetTaskName(task.name);
    setTaskStartDate(task.startDate);
    setTaskStartTime(task.startTime);
    setTaskEndDate(task.endDate);
    setTaskEndTime(task.endTime);
    setTaskProgress(task.progress);
  };

  // 編輯時長
  const handleEditStudyTime = () => {
    const newMinutes = prompt("請輸入新的累計研究時間（分鐘）:", Math.floor(currentRecord.studyTime / 60).toString());
    if (newMinutes !== null) {
      const mins = parseInt(newMinutes, 10);
      if (!isNaN(mins) && mins >= 0) {
        updateCurrentRecord({ studyTime: mins * 60 });
      }
    }
  };

  // 產生月曆天數
  const getDaysInMonth = (year: number, month: number) => {
    return new Date(year, month + 1, 0).getDate();
  };

  const daysInMonth = getDaysInMonth(calendarYear, calendarMonth);
  const firstDayIndex = new Date(calendarYear, calendarMonth, 1).getDay();
  const calendarDays = Array.from({ length: daysInMonth }, (_, i) => i + 1);
  const blankDays = Array.from({ length: firstDayIndex }, (_, i) => i);

  // 統計進度百分比
  const totalProgressPercent =
    currentRecord.tasks.length > 0
      ? Math.round(currentRecord.tasks.reduce((sum, t) => sum + Number(t.progress), 0) / currentRecord.tasks.length)
      : 0;

  // 動態生成 2026 到 2035 年的年份陣列
  const yearsArray = Array.from({ length: 10 }, (_, i) => 2026 + i);

  return (
    <div style={{ backgroundColor: "#f4f6f9", minHeight: "100vh", fontFamily: "sans-serif", color: "#333" }}>
      
      {/* 注入 RWD 斷點樣式：讓手機版與電腦版能自適應切換 */}
      <style>{`
        .rwd-grid {
          display: flex !important;
          flex-direction: column !important;
          gap: 30px !important;
        }
        .rwd-item {
          width: 100% !important;
        }
        @media (min-width: 900px) {
          .rwd-grid {
            display: grid !important;
            grid-template-columns: 1fr 1fr !important;
          }
        }
      `}</style>

      {/* 頂部導覽列 - 海軍藍 */}
      <header style={{ backgroundColor: "#002060", color: "#fff", padding: "15px 20px", display: "flex", flexDirection: "column", gap: "10px", boxShadow: "0 2px 10px rgba(0,0,0,0.1)" }}>
        <div style={{ display: "flex", alignItems: "center", width: "100%", flexWrap: "wrap", gap: "15px" }}>
          
          {/* 新要求結構：[空格內容可編輯] 研究學習日誌 [年/月/日] */}
          <div style={{ display: "flex", alignItems: "center", gap: "10px", flex: "1 1 100%", lgFlex: "1", flexWrap: "wrap" }}>
            <input
              type="text"
              value={tempNote}
              onChange={(e) => setTempNote(e.target.value)}
              placeholder="點擊輸入日誌主題內容..."
              style={{
                backgroundColor: "rgba(255, 255, 255, 0.15)",
                border: "1px solid rgba(255, 255, 255, 0.3)",
                borderRadius: "6px",
                color: "#fff",
                padding: "8px 12px",
                fontSize: "1.1rem",
                width: "100%",
                maxWidth: "280px",
                fontWeight: "500"
              }}
            />
            <span style={{ fontSize: "1.3rem", fontWeight: "bold", letterSpacing: "1px", whiteSpace: "nowrap" }}>
              研究學習日誌 {formatDisplayDate(selectedDate)}
            </span>
            <button
              onClick={handleSaveTitleNote}
              style={{
                backgroundColor: "#fff",
                color: "#002060",
                border: "none",
                padding: "8px 14px",
                borderRadius: "6px",
                cursor: "pointer",
                fontWeight: "bold",
                fontSize: "0.9rem"
              }}
            >
              儲存變更
            </button>
          </div>
          
          {/* 5. 每日更新日誌日期快捷選擇與跳轉 */}
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <span style={{ fontSize: "0.95rem", opacity: 0.9 }}>跳轉指定日誌：</span>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => {
                setSelectedDate(e.target.value);
                setIsTimerRunning(false); // 切換日期先暫停計時
              }}
              style={{ padding: "6px 10px", borderRadius: "6px", border: "none", fontSize: "0.95rem", fontWeight: "bold", color: "#002060" }}
            />
          </div>
        </div>
      </header>

      {/* 主內容區 - 套用 rwd-grid 類別 */}
      <main className="rwd-grid" style={{ maxWidth: "1400px", margin: "30px auto", padding: "0 20px" }}>
        
        {/* 左側欄 */}
        <div className="rwd-item" style={{ display: "flex", flexDirection: "column", gap: "30px" }}>
          
          {/* 今日學習時間（計時器）區塊 */}
          <section style={{ backgroundColor: "#fff", borderRadius: "12px", padding: "25px", boxShadow: "0 4px 6px rgba(0,0,0,0.05)", borderLeft: "6px solid #002060" }}>
            <h2 style={{ color: "#002060", fontSize: "1.4rem", marginBottom: "20px", borderBottom: "2px solid #eef2f6", paddingBottom: "10px" }}>今日學習時間與任務</h2>
            <div style={{ display: "flex", flexDirection: "column", gap: "15px" }}>
              <div style={{ display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap" }}>
                <label style={{ fontWeight: "bold", width: "80px" }}>任務名稱:</label>
                <input
                  type="text"
                  value={currentTaskName}
                  onChange={(e) => setCurrentTaskName(e.target.value)}
                  style={{ flex: 1, minWidth: "180px", padding: "8px 12px", borderRadius: "6px", border: "1px solid #ccc" }}
                />
              </div>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", backgroundColor: "#f0f4f8", padding: "20px", borderRadius: "8px", marginTop: "10px", flexWrap: "wrap", gap: "15px" }}>
                <div>
                  <div style={{ fontSize: "0.9rem", color: "#666" }}>當前任務：{currentTaskName}</div>
                  <div style={{ fontSize: "2.5rem", fontWeight: "bold", color: "#002060", fontFamily: "monospace", margin: "5px 0" }}>
                    {formatTime(currentRecord.studyTime)}
                  </div>
                </div>
                <div style={{ display: "flex", gap: "10px" }}>
                  <button
                    onClick={() => setIsTimerRunning(!isTimerRunning)}
                    style={{ backgroundColor: isTimerRunning ? "#d9383a" : "#002060", color: "#fff", border: "none", padding: "10px 20px", borderRadius: "6px", cursor: "pointer", fontWeight: "bold" }}
                  >
                    {isTimerRunning ? "暫停計時" : "開始計時"}
                  </button>
                  <button
                    onClick={handleEditStudyTime}
                    style={{ backgroundColor: "#fff", color: "#002060", border: "1px solid #002060", padding: "10px 15px", borderRadius: "6px", cursor: "pointer" }}
                  >
                    編輯時長
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* 每日打卡區塊（年份升級為 2026 - 2035） */}
          <section style={{ backgroundColor: "#fff", borderRadius: "12px", padding: "25px", boxShadow: "0 4px 6px rgba(0,0,0,0.05)", borderLeft: "6px solid #002060" }}>
            <h2 style={{ color: "#002060", fontSize: "1.4rem", marginBottom: "20px", borderBottom: "2px solid #eef2f6", paddingBottom: "10px" }}>每日打卡與記錄</h2>
            
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px", flexWrap: "wrap", gap: "15px" }}>
              <div style={{ display: "flex", gap: "10px" }}>
                <button
                  onClick={() => updateCurrentRecord({ punchedIn: true })}
                  style={{ backgroundColor: currentRecord.punchedIn ? "#8faadc" : "#002060", color: "#fff", border: "none", padding: "10px 25px", borderRadius: "6px", cursor: "pointer", fontWeight: "bold" }}
                  disabled={currentRecord.punchedIn}
                >
                  {currentRecord.punchedIn ? "今日已打卡 ✓" : "點擊今日打卡 📌"}
                </button>
                {currentRecord.punchedIn && (
                  <button
                    onClick={() => updateCurrentRecord({ punchedIn: false })}
                    style={{ backgroundColor: "#fff", color: "#d9383a", border: "1px solid #d9383a", padding: "10px 15px", borderRadius: "6px", cursor: "pointer" }}
                  >
                    取消打卡
                  </button>
                )}
              </div>

              {/* 時間表年月選擇 - 年份調整為 2026 至 2035 */}
              <div style={{ display: "flex", gap: "5px" }}>
                <select value={calendarYear} onChange={(e) => setCalendarYear(Number(e.target.value))} style={{ padding: "6px", borderRadius: "4px", border: "1px solid #ccc" }}>
                  {yearsArray.map((y) => <option key={y} value={y}>{y}年</option>)}
                </select>
                <select value={calendarMonth} onChange={(e) => setCalendarMonth(Number(e.target.value))} style={{ padding: "6px", borderRadius: "4px", border: "1px solid #ccc" }}>
                  {Array.from({ length: 12 }, (_, i) => <option key={i} value={i}>{i + 1}月</option>)}
                </select>
              </div>
            </div>

            {/* 月曆網格 */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: "5px", textAlign: "center", fontSize: "0.85rem" }}>
              {["日", "一", "二", "三", "四", "五", "六"].map((d) => (
                <div key={d} style={{ fontWeight: "bold", padding: "5px", color: "#666" }}>{d}</div>
              ))}
              {blankDays.map((b) => <div key={`b-${b}`} />)}
              {calendarDays.map((day) => {
                const dateString = `${calendarYear}-${(calendarMonth + 1).toString().padStart(2, "0")}-${day.toString().padStart(2, "0")}`;
                const isPunched = db[dateString]?.punchedIn;
                const isSelected = dateString === selectedDate;

                return (
                  <div
                    key={day}
                    onClick={() => {
                      setSelectedDate(dateString);
                      setIsTimerRunning(false);
                    }}
                    style={{
                      padding: "10px 0",
                      borderRadius: "6px",
                      cursor: "pointer",
                      backgroundColor: isSelected ? "#002060" : isPunched ? "#e2ebf8" : "#f8f9fa",
                      color: isSelected ? "#fff" : isPunched ? "#002060" : "#333",
                      fontWeight: isPunched || isSelected ? "bold" : "normal",
                      border: isPunched ? "1px solid #8faadc" : "1px solid transparent",
                    }}
                  >
                    {day}
                    {isPunched && <div style={{ fontSize: "0.6rem" }}>📌</div>}
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        {/* 右側欄 */}
        <div className="rwd-item" style={{ display: "flex", flexDirection: "column", gap: "30px" }}>
          
          {/* 任務完成狀況區塊 */}
          <section style={{ backgroundColor: "#fff", borderRadius: "12px", padding: "25px", boxShadow: "0 4px 6px rgba(0,0,0,0.05)", borderLeft: "6px solid #002060" }}>
            <h2 style={{ color: "#002060", fontSize: "1.4rem", marginBottom: "20px", borderBottom: "2px solid #eef2f6", paddingBottom: "10px" }}>任務管理與進度自評</h2>
            
            {/* 新增/編輯任務表單 */}
            <div style={{ backgroundColor: "#f8f9fa", padding: "15px", borderRadius: "8px", display: "flex", flexDirection: "column", gap: "10px", marginBottom: "15px" }}>
              <div style={{ fontWeight: "bold", color: "#002060" }}>{editingTaskId ? "✏️ 編輯任務設定" : "➕ 新增進度任務"}</div>
              <input
                type="text"
                placeholder="輸入任務/研究主題名稱..."
                value={newPresetTaskName}
                onChange={(e) => setNewPresetTaskName(e.target.value)}
                style={{ padding: "8px", borderRadius: "4px", border: "1px solid #ccc" }}
              />
              <div style={{ display: "grid", gridTemplateColumns: "1fr", smGridTemplateColumns: "1fr 1fr", gap: "10px", fontSize: "0.9rem" }}>
                <div>
                  <label style={{ display: "block", color: "#666" }}>起始時間：</label>
                  <input type="date" value={taskStartDate} onChange={(e) => setTaskStartDate(e.target.value)} style={{ width: "100%", padding: "4px" }} />
                  <input type="time" value={taskStartTime} onChange={(e) => setTaskStartTime(e.target.value)} style={{ width: "100%", padding: "4px", marginTop: "4px" }} />
                </div>
                <div>
                  <label style={{ display: "block", color: "#666" }}>結束時間：</label>
                  <input type="date" value={taskEndDate} onChange={(e) => setTaskEndDate(e.target.value)} style={{ width: "100%", padding: "4px" }} />
                  <input type="time" value={taskEndTime} onChange={(e) => setTaskEndTime(e.target.value)} style={{ width: "100%", padding: "4px", marginTop: "4px" }} />
                </div>
              </div>
              <div>
                <label style={{ fontSize: "0.9rem", color: "#666" }}>自評完成度: <strong style={{ color: "#002060" }}>{taskProgress}%</strong></label>
                <input type="range" min="0" max="100" value={taskProgress} onChange={(e) => setTaskProgress(Number(e.target.value))} style={{ width: "100%" }} />
              </div>
              <div style={{ display: "flex", gap: "10px", marginTop: "5px" }}>
                <button onClick={handleSaveTask} style={{ flex: 1, backgroundColor: "#002060", color: "#fff", border: "none", padding: "8px", borderRadius: "4px", cursor: "pointer", fontWeight: "bold" }}>
                  {editingTaskId ? "儲存修改" : "加入今日列表"}
                </button>
                {editingTaskId && (
                  <button onClick={() => { setEditingTaskId(null); setNewPresetTaskName(""); setTaskProgress(0); }} style={{ backgroundColor: "#ccc", border: "none", padding: "8px", borderRadius: "4px" }}>
                    取消
                  </button>
                )}
              </div>
            </div>

            {/* 當日任務列表 */}
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              {currentRecord.tasks.length === 0 ? (
                <p style={{ color: "#999", textAlign: "center", fontSize: "0.9rem" }}>今日尚未建立任何進度任務</p>
              ) : (
                currentRecord.tasks.map((task) => (
                  <div key={task.id} style={{ border: "1px solid #eef2f6", padding: "12px", borderRadius: "6px", display: "flex", justifyContent: "space-between", alignItems: "center", backgroundColor: "#fff", flexWrap: "wrap", gap: "10px" }}>
                    <div style={{ flex: 1, minWidth: "200px" }}>
                      <div style={{ fontWeight: "bold" }}>{task.name}</div>
                      <div style={{ fontSize: "0.75rem", color: "#888", marginTop: "4px" }}>
                        ⏱️ {task.startDate} {task.startTime} ~ {task.endDate} {task.endTime}
                      </div>
                      <div style={{ marginTop: "6px", display: "flex", alignItems: "center", gap: "8px" }}>
                        <span style={{ fontSize: "0.8rem", backgroundColor: "#e2ebf8", color: "#002060", padding: "2px 6px", borderRadius: "4px" }}>進度: {task.progress}%</span>
                      </div>
                    </div>
                    <div style={{ display: "flex", gap: "6px" }}>
                      <button onClick={() => handleEditTaskClick(task)} style={{ backgroundColor: "#f0f4f8", border: "none", color: "#002060", padding: "6px 10px", borderRadius: "4px", cursor: "pointer", fontSize: "0.8rem" }}>
                        編輯
                      </button>
                      <button
                        onClick={() => updateCurrentRecord({ tasks: currentRecord.tasks.filter((t) => t.id !== task.id) })}
                        style={{ backgroundColor: "#fff", border: "1px solid #d9383a", color: "#d9383a", padding: "6px 10px", borderRadius: "4px", cursor: "pointer", fontSize: "0.8rem" }}
                      >
                        刪除
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>
      </main>

      {/* 下方通欄看板區 */}
      <footer style={{ maxWidth: "1400px", margin: "0 auto 50px auto", padding: "0 20px" }}>
        
        {/* 今日統計看板 - 套用 rwd-grid 類別 */}
        <section style={{ backgroundColor: "#fff", borderRadius: "12px", padding: "25px", boxShadow: "0 4px 6px rgba(0,0,0,0.05)", borderTop: "6px solid #002060" }}>
          <h2 style={{ color: "#002060", fontSize: "1.5rem", marginBottom: "20px", borderBottom: "2px solid #eef2f6", paddingBottom: "10px" }}>今日統計與心得覆盤看板</h2>
          
          <div className="rwd-grid">
            
            {/* 分區: 進度總覽 */}
            <div className="rwd-item" style={{ backgroundColor: "#f8f9fa", padding: "18px", borderRadius: "8px", boxSizing: "border-box" }}>
              <h3 style={{ fontSize: "1.1rem", color: "#002060", margin: "0 0 12px 0", fontWeight: "bold" }}>任務進度總覽</h3>
              <div style={{ display: "flex", alignItems: "center", gap: "15px", marginTop: "15px", flexWrap: "wrap" }}>
                <div style={{ width: "80px", height: "80px", borderRadius: "50%", border: "6px solid #002060", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "1.3rem", fontWeight: "bold", color: "#002060", flexShrink: 0 }}>
                  {totalProgressPercent}%
                </div>
                <div>
                  <div style={{ fontSize: "0.9rem", color: "#666" }}>當前日期：<strong>{formatDisplayDate(selectedDate)}</strong></div>
                  <div style={{ fontSize: "0.9rem", color: "#666", marginTop: "4px" }}>今日累計建立任務數：<strong>{currentRecord.tasks.length}</strong> 個</div>
                </div>
              </div>
            </div>

            {/* 分區: 研究時間與事項 */}
            <div className="rwd-item" style={{ backgroundColor: "#f8f9fa", padding: "18px", borderRadius: "8px", boxSizing: "border-box" }}>
              <h3 style={{ fontSize: "1.1rem", color: "#002060", margin: "0 0 12px 0", fontWeight: "bold" }}>研究時間與計時事項</h3>
              <p style={{ margin: "5px 0", fontSize: "0.95rem" }}>
                🕒 今日累計投入時間：<strong style={{ fontSize: "1.2rem", color: "#002060" }}>{formatTime(currentRecord.studyTime)}</strong>
              </p>
              <p style={{ margin: "5px 0", fontSize: "0.95rem", color: "#555" }}>
                📌 當前追蹤研究主題：<strong>{currentTaskName}</strong>
              </p>
              <button onClick={handleEditStudyTime} style={{ marginTop: "8px", fontSize: "0.8rem", padding: "4px 8px", backgroundColor: "#fff", border: "1px solid #ccc", borderRadius: "4px", cursor: "pointer" }}>
                ⚙️ 修正總時長
              </button>
            </div>

            {/* 分區: 已完成任務清單摘要 */}
            <div className="rwd-item" style={{ backgroundColor: "#f8f9fa", padding: "18px", borderRadius: "8px", boxSizing: "border-box" }}>
              <h3 style={{ fontSize: "1.1rem", color: "#002060", margin: "0 0 12px 0", fontWeight: "bold" }}>已追蹤任務明細</h3>
              <ul style={{ paddingLeft: "20px", margin: 0, fontSize: "0.9rem", display: "flex", flexDirection: "column", gap: "6px" }}>
                {currentRecord.tasks.map((t) => (
                  <li key={t.id}>
                    <strong>[{t.progress}%]</strong> {t.name} <span style={{ fontSize: "0.75rem", color: "#777" }}>({t.startTime}~{t.endTime})</span>
                  </li>
                ))}
                {currentRecord.tasks.length === 0 && <span style={{ color: "#999" }}>暫無任務摘要</span>}
              </ul>
            </div>

            {/* 分區: 覆盤與備忘錄 */}
            <div className="rwd-item" style={{ backgroundColor: "#f8f9fa", padding: "18px", borderRadius: "8px", boxSizing: "border-box" }}>
              <h3 style={{ fontSize: "1.1rem", color: "#002060", margin: "0 0 12px 0", fontWeight: "bold" }}>心得覆盤與隔日提醒</h3>
              
              <div style={{ display: "flex", gap: "8px", marginBottom: "12px" }}>
                <input
                  type="text"
                  placeholder="輸入今日心得或明日提醒..."
                  value={newReflection}
                  onChange={(e) => setNewReflection(e.target.value)}
                  style={{ flex: 1, padding: "6px", borderRadius: "4px", border: "1px solid #ccc", fontSize: "0.9rem", minWidth: "100px" }}
                />
                <button
                  onClick={() => {
                    if (!newReflection.trim()) return;
                    const newRef = { id: Date.now().toString(), content: newReflection };
                    updateCurrentRecord({ reflections: [...currentRecord.reflections, newRef] });
                    setNewReflection("");
                  }}
                  style={{ backgroundColor: "#002060", color: "#fff", border: "none", padding: "6px 12px", borderRadius: "4px", cursor: "pointer", fontSize: "0.9rem", flexShrink: 0 }}
                >
                  新增
                </button>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "6px", maxHeight: "120px", overflowY: "auto" }}>
                {currentRecord.reflections.map((ref) => (
                  <div key={ref.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", backgroundColor: "#fff", padding: "6px 10px", borderRadius: "4px", fontSize: "0.85rem", border: "1px solid #eef2f6", gap: "10px" }}>
                    <span style={{ wordBreak: "break-all" }}>💡 {ref.content}</span>
                    <button
                      onClick={() => updateCurrentRecord({ reflections: currentRecord.reflections.filter((r) => r.id !== ref.id) })}
                      style={{ background: "none", border: "none", color: "#d9383a", cursor: "pointer", fontWeight: "bold", flexShrink: 0 }}
                    >
                      ✕
                    </button>
                  </div>
                ))}
                {currentRecord.reflections.length === 0 && <span style={{ color: "#999", fontSize: "0.85rem" }}>今天還沒寫下覆盤心得。</span>}
              </div>
            </div>

          </div>
        </section>
      </footer>
    </div>
  );
}