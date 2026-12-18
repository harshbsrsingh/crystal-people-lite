# AI Design Rationale & Future Improvements

## Why I Used AI This Way

When designing AI for a 20-person monthly check-in tool, the easy—but low-value—choice would be adding a floating chatbot or generating generic praise summaries from a single comment. Instead, I targeted the two places where monthly check-ins fail in real operations teams:

1. **Manager Feedback Quality & Score–Comment Misalignment (`AI Review Coach`):**  
   Managers reviewing 20 people every month experience review fatigue. Two predictable failure modes follow: vague one-liners (*"Doing fine"*), or **score–comment disconnects** (e.g., giving `2/5` in Attendance while writing only about project output, leaving the employee confused and unsupported). Before a manager submits, the coach reads the 3 proposed scores, their draft note, and the employee's prior Supabase check-ins, flags gaps (`Score–Comment Gap` vs. `Needs Specifics` vs. `Aligned`), and drafts a grounded, respectful rewrite with one-click application. The manager remains firmly in the loop—AI advises, never auto-submits.

2. **Cross-Month Pattern Detection (`AI Team Pulse` & `Personal Growth Brief`):**  
   Raw rows in a database hide multi-month drift. **Team Pulse** scans all 20 employees' longitudinal history simultaneously to surface early warnings (such as an employee whose Output Quality rose `3 → 4 → 5` while Attendance slipped `4 → 3 → 2`, signaling burnout or shift-scheduling friction) alongside department-wide themes. On the **Employee Dashboard**, the **Personal Growth Brief** translates past manager comments and dimension scores into concrete, practical next-month habits rather than leaving an employee staring at numbers alone.

---

## What I Would Improve With More Time

1. **Real Authentication & Row-Level Security Enforcement:**  
   Swap hardcoded demo accounts for Supabase Auth + OIDC/SSO and enforce `auth.uid()` directly in Postgres RLS policies so data isolation holds at the database layer, not only in Next.js Route Handlers.

2. **Cross-Manager Calibration & Bias Checks:**  
   As Crystal Group grows past 20 employees and adds multiple shift managers, detect scoring drift or leniency/severity skew across departments and prompt managers with calibrated cold-chain rubric examples.

3. **Goal Tracking Closed-Loop Between Months:**  
   Persist each review's "Next-Month Focus Action" as a lightweight check-in item in Supabase so next month's review form and AI Coach automatically verify follow-through against last month's commitment.

4. **Automated Eval Suite & Rate-Limit Caching:**  
   Cache `Team Pulse` and `Employee Growth Brief` results in Postgres keyed by latest `updated_at` timestamp (eliminating redundant free-tier API calls when underlying reviews haven't changed) and run golden-dataset prompt evaluations in CI to prevent regressions in score-gap detection.
