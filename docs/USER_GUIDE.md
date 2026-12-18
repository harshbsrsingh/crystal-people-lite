# Crystal People (Lite) — User Guide

**Live App:** https://crystal-people-lite-ivory.vercel.app  
**Scope:** Monthly performance check-in workspace for Crystal Group (Cold Chain Operations · 20 employees)

---

## 1. Signing In & Switching Roles

1. Open **https://crystal-people-lite-ivory.vercel.app**.
2. Choose either sign-in method:
   - **One-Click Role Access:**
     - Click **Vikram Nair — Manager Console** to sign in as the Operations Manager overseeing all 20 employees.
     - Or click any featured employee card (**Priya Sharma**, **Rohan Mehta**, **Meera Iyer**) to jump straight into an employee portal.
   - **Directory Sign-In Form:** Pick any of the 21 accounts from **Quick Pick from Directory**, verify the pre-filled work email, enter passcode **`1234`**, and click **Sign in to Workspace**.
3. **Switching Roles/Accounts Anytime:** Once inside, use the top navigation bar:
   - Click **Manager Dashboard** (when signed in as an employee) or **Employee View** (when signed in as a manager) to switch roles in one click.
   - Or use the **Switch active demo user** dropdown (`Vikram Nair` + all 20 employees) to inspect any team member's portal directly.

---

## 2. Manager Console Guide (`/manager`)

### A. Reviewing Monthly Metrics & Filtering the 20-Employee Roster
- The top KPI strip displays **Cycle Completion** (`reviewed/20` + percentage bar), **Team Avg**, **Dimension Averages** (`Output`, `Attendance`, `Teamwork`), and **Attention Signals** (employees with a score ≤ 2 or a multi-month declining trend).
- Use the **Month selector** (`December 2026`, `November 2026`, etc.) in the top-right to browse or score any cycle.
- In the left **Team Roster (20)** sidebar:
  - Search by employee name, role, department, or Cold Chain hub.
  - Filter by **Department** (`All Depts` or any of the 5 operational units), **Status** (`All`, `Pending`, `Done`, `Flagged`), and **Sort** (`Pending First`, `Name (A–Z)`, `Highest Score`, `Lowest Score`).

### B. Scoring an Employee & Using the AI Review Coach
1. Select an employee from the roster. Their profile header shows their **Prior Check-Ins** (expandable to view all historical months) and any **Trajectory Signal** alerts.
2. Score **`1`–`5`** across **Output Quality**, **Attendance**, and **Teamwork**. Live rubric descriptions update beneath each score, and delta chips (`+1 vs Nov 26`, `-2 vs Nov 26`) highlight changes from the prior month.
3. Write concrete coaching observations in **Written Manager Feedback**.
4. *(Optional)* Click **AI Coach: Check & Sharpen Feedback** (or **AI Coach: Draft Grounded Feedback** if the box is empty):
   - Gemini evaluates whether your comment matches all three numeric scores and prior history (`Aligned with Scores`, `Score–Comment Gap Detected`, or `Needs Specifics`).
   - Review the observations and **Next-month focus**, then click **Apply Suggestion** to copy the draft into the comment box (or **Dismiss** to keep your own wording).
5. Click **Submit Monthly Review** (or **Update Monthly Review**) to persist to Supabase, or click **Save & Next Pending** to save and automatically advance to the next pending employee.

### C. Team Matrix Heatmap & CSV Export
- Click the **Team Matrix** tab to inspect all **5 Department Health** cards alongside an interactive **20-employee × 4-month heatmap**. Click any score or `Pending` cell to open that exact employee and month in the check-in editor.
- Click **Export CSV** in the top toolbar to download a spreadsheet (`crystal-people-YYYY-MM.csv`) containing all 20 employees' scores, comments, status, and timestamps for the selected month.

### D. AI Team Pulse
- Click the **AI Team Pulse** tab and press **Run Team Pulse** to synthesize all 20 employees' multi-month check-in histories into an **Executive Summary**, **Proactive Attention Signals** (with one-click links to open each flagged employee's review), **Top Momentum**, and **Department Themes**.

---

## 3. Employee Portal Guide (`/employee`)

1. **Personal Score Overview:** The top profile card displays your **Overall Average**, month-over-month delta, and visual progress bars for **Output Avg**, **Attendance Avg**, and **Teamwork Avg**.
2. **AI Personal Growth & Action Brief:** Click **Analyze My Growth Trajectory** to synthesize your historical ratings and manager notes into **Key Strengths** and a **Next Month Focus** with concrete action steps.
3. **Interactive Score Progression Chart:** Hover or click any month node (`Sep 26`–`Dec 26`) to inspect exact scores for that month in the summary strip and highlight the corresponding timeline card below.
4. **Check-In Timeline & Print Summary:** Scroll through your newest-first monthly cards (each showing segmented `1–5` bars, manager feedback, and Supabase timestamps), filter notes with the search bar, or click **Print Summary** to save/print a clean 1-on-1 prep sheet.
