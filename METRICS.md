# Metrics

## North Star
The North Star is **trusted completed cost audits per month**: reports where a user enters or reviews workload data, reaches the results page and does not immediately abandon because the numbers are implausible. This is closer to product value than daily active users for a tool used episodically.

## Input metrics
1. Landing-to-workload-start rate.
2. Workload-start-to-results completion rate.
3. Results-to-voluntary-email-save or call-request rate, segmented by estimated savings band.

## Instrument first
Instrument anonymous events for `workload_started`, `workload_line_added`, `ai_intake_succeeded`, `ai_intake_failed`, `report_calculated`, `report_saved`, and `call_requested`. Do not log raw prompts, email addresses or company names in analytics. Capture pricing catalog version and calculation timestamp so a report can be reproduced.

## Change direction threshold
If fewer than 20% of visitors who start a workload reach a result after 100 starts, interview users and simplify token entry before adding more optimization levers. If more than 30% of users say the recommendations are not trustworthy, prioritize benchmark evidence and price freshness over growth features.
