#!/bin/bash
# run_sync_agent.sh — Run the job sync agent and log output
# Registered with launchd for automated scheduling

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"
LOG_DIR="$PROJECT_DIR/reports/logs"
LOG_FILE="$LOG_DIR/sync-$(date +%Y-%m-%d-%H%M).log"
TODAY="$(date +%Y-%m-%d)"
LOCK="$PROJECT_DIR/tools/.run_sync_agent.pid"

# Every run (hourly 07:00–20:00): email the team about new Help Center requests.
if [ "$(date +%H)" -ge 7 ]; then
  python3 "$SCRIPT_DIR/help_request_alerts.py" >> "$PROJECT_DIR/reports/logs/help-alerts.log" 2>&1
fi

# launchd starts this every hour 07:00–20:00 and at login, so a day missed because the Mac was
# off or asleep at 07:00 is caught up as soon as it is on. Run at most once a day (--force overrides).
if [ "$1" != "--force" ]; then
  [ "$(date +%H)" -lt 7 ] && exit 0
  [ -f "$PROJECT_DIR/reports/daily-sync/$TODAY.md" ] && exit 0
fi
# One run at a time (a stale lock from a crash or reboot is ignored).
if [ -f "$LOCK" ] && kill -0 "$(cat "$LOCK")" 2>/dev/null; then exit 0; fi
echo $$ > "$LOCK"
trap 'rm -f "$LOCK"' EXIT

mkdir -p "$LOG_DIR"

# Keep the Mac awake until this script ends (it idle-slept mid-run on battery once).
/usr/bin/caffeinate -i -w $$ &

echo "=== Job Sync Agent ===" | tee "$LOG_FILE"
echo "Started: $(date)" | tee -a "$LOG_FILE"

# 1) Open/close jobs to match the careers page, build new jobs with the
#    /job-seo-generator skill, push, and email the report at 09:00 Malta time.
echo "=== Daily Job Sync (open/close) ===" | tee -a "$LOG_FILE"
python3 "$SCRIPT_DIR/daily_job_sync.py" --send-at 09:00 2>&1 | tee -a "$LOG_FILE"
EXIT_CODE=${PIPESTATUS[0]}
# Exit 2 = the sync caught its own crash and already emailed an alert. Anything else
# non-zero (syntax/import error, killed) gets a plain alert from here.
if [ "$EXIT_CODE" -ne 0 ] && [ "$EXIT_CODE" -ne 2 ]; then
  python3 "$SCRIPT_DIR/send_alert.py" "⚠️ Daily job sync FAILED — $(date +%Y-%m-%d) (exit $EXIT_CODE)" \
    "$(tail -n 60 "$LOG_FILE")" 2>&1 | tee -a "$LOG_FILE"
fi

# 2) The older SEO/GSC analysis report — saved to reports/, no second email.
echo "" | tee -a "$LOG_FILE"
echo "=== SEO / GSC analysis (job_sync_agent.py, no email) ===" | tee -a "$LOG_FILE"
python3 "$SCRIPT_DIR/job_sync_agent.py" --no-email 2>&1 | tee -a "$LOG_FILE"
echo "" | tee -a "$LOG_FILE"
echo "=== Articles: Sources + By the numbers ===" | tee -a "$LOG_FILE"
# Daily: new articles get their Sources list and facts box. Mondays: refresh every article's numbers.
python3 "$SCRIPT_DIR/article_sources_facts.py" --missing --commit 2>&1 | tail -n 3 | tee -a "$LOG_FILE"
if [ "$(date +%u)" = "1" ]; then
  python3 "$SCRIPT_DIR/article_sources_facts.py" --facts --commit 2>&1 | tail -n 3 | tee -a "$LOG_FILE"
  # 30-day check-up from Search Console -> reports/article-checkup.json (shown in /admin/seo → Articles)
  python3 "$SCRIPT_DIR/article_checkup.py" --commit 2>&1 | grep -v Warning | tail -n 2 | tee -a "$LOG_FILE"
fi
echo "" | tee -a "$LOG_FILE"
echo "=== Help Center: open-jobs list + bubble on every page ===" | tee -a "$LOG_FILE"
python3 "$SCRIPT_DIR/build_open_jobs_json.py" 2>&1 | tee -a "$LOG_FILE"
python3 "$SCRIPT_DIR/add_help_widget_sitewide.py" --commit 2>&1 | tail -n 2 | tee -a "$LOG_FILE"
echo "" | tee -a "$LOG_FILE"
echo "=== SEO Course Automation ===" | tee -a "$LOG_FILE"
python3 "$SCRIPT_DIR/apply_analytics_tracking.py" 2>&1 | tee -a "$LOG_FILE"
python3 "$SCRIPT_DIR/build_seo_service_catalog.py" 2>&1 | tee -a "$LOG_FILE"
python3 "$SCRIPT_DIR/seo_course_automation.py" 2>&1 | tee -a "$LOG_FILE"
SEO_EXIT_CODE=${PIPESTATUS[0]}
echo "" | tee -a "$LOG_FILE"
echo "=== Jobs in Malta KPIs (JOBS IN MALTA RANKING/track_kpis.py) ===" | tee -a "$LOG_FILE"
# Daily row in kpi-tracker.csv + reports/jobs-in-malta-kpis/latest.md, committed and pushed (Admin › Jobs in Malta KPIs).
python3 "$PROJECT_DIR/JOBS IN MALTA RANKING/track_kpis.py" --commit 2>&1 | grep -v -i "warning" | tail -n 4 | tee -a "$LOG_FILE"
# Mondays: weekly Study in Malta row in "STUDY IN MALTA RANKING/22-WEEKLY-SEO-TRACKING.csv", committed and pushed.
if [ "$(date +%u)" = "1" ]; then
  echo "=== Study in Malta weekly KPIs (STUDY IN MALTA RANKING/track_study_kpis.py) ===" | tee -a "$LOG_FILE"
  python3 "$PROJECT_DIR/STUDY IN MALTA RANKING/track_study_kpis.py" --commit 2>&1 | grep -v -i "warning" | tail -n 3 | tee -a "$LOG_FILE"
fi
echo "Finished: $(date) | Exit: $EXIT_CODE" | tee -a "$LOG_FILE"

# Keep only last 20 logs
ls -t "$LOG_DIR"/sync-*.log 2>/dev/null | tail -n +21 | xargs rm -f 2>/dev/null

if [ "$SEO_EXIT_CODE" -ne 0 ]; then
  exit "$SEO_EXIT_CODE"
fi
exit "$EXIT_CODE"
