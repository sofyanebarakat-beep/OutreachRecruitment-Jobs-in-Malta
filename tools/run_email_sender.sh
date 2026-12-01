#!/bin/bash
# Send queued email campaigns (Admin › Email Templates) slowly via Google Workspace.
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
exec /usr/bin/python3 "$SCRIPT_DIR/email_campaign_sender.py"
